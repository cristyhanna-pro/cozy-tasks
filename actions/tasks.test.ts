import { describe, it, expect, vi, beforeEach } from "vitest";

const { revealForTask, getCalendarContext } = vi.hoisted(() => ({
  revealForTask: vi.fn(),
  getCalendarContext: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/google/session", () => ({ getCalendarContext }));
vi.mock("@/lib/google/calendar", () => ({
  createCalendarEvent: vi.fn(),
  updateCalendarEvent: vi.fn(),
  deleteCalendarEvent: vi.fn(),
}));
vi.mock("@/lib/mural/reveal", () => ({ revealForTask }));

import { updateTask } from "./tasks";
import { todayInSaoPaulo } from "@/lib/stock";

const ID = "t1";
let db: never;

/** Fake tasks table holding one task with the given status; records the read filters. */
function setup(status: string) {
  const task = { id: ID, status, due_date: null, google_event_id: null };
  const filters: [string, string][] = [];
  const chain = (result: () => unknown) => {
    const q = {
      eq: (col: string, val: string) => { filters.push([col, val]); return q; },
      select: () => q,
      single: async () => ({ data: result(), error: null }),
    };
    return q;
  };
  const supabase = {
    from: () => ({
      select: () => chain(() => ({ status: task.status })),
      update: (row: object) => chain(() => Object.assign(task, row)),
    }),
  };
  db = supabase as never;
  getCalendarContext.mockResolvedValue({ supabase, user: { id: "u1" }, providerToken: null, calendarEnabled: false });
  return { filters };
}

const card = { id: "c1" };

describe("updateTask reveal", () => {
  beforeEach(() => {
    revealForTask.mockReset().mockResolvedValue([card]);
  });

  it("does not reveal when the new status is todo", async () => {
    setup("done");
    expect(await updateTask(ID, { status: "todo" }, "2026-12-21")).toMatchObject({ cards: [] });
    expect(revealForTask).not.toHaveBeenCalled();
  });

  it("reveals on todo to done with the given day and returns the cards", async () => {
    const { filters } = setup("todo");
    expect(await updateTask(ID, { status: "done" }, "2026-12-21")).toMatchObject({ cards: [card] });
    expect(revealForTask).toHaveBeenCalledWith(db, "u1", ID, "2026-12-21");
    // Previous-status read is scoped by id and user.
    expect(filters.slice(0, 2)).toEqual([["id", ID], ["user_id", "u1"]]);
  });

  it.each([undefined, "ontem"])("falls back to the Sao Paulo day when today is %s", async today => {
    setup("todo");
    await updateTask(ID, { status: "done" }, today);
    expect(revealForTask).toHaveBeenCalledWith(db, "u1", ID, todayInSaoPaulo());
  });

  it("does not reveal when editing an already done task", async () => {
    setup("done");
    expect(await updateTask(ID, { title: "Novo", status: "done" }, "2026-12-21")).toMatchObject({ cards: [] });
    expect(revealForTask).not.toHaveBeenCalled();
  });
});

/** Fake tasks table that stores every row, so inserts are visible to later reads. */
function setupTable(fields: object) {
  const rows: Record<string, unknown>[] = [{
    id: ID, user_id: "u1", title: "Regar plantas", description: null, status: "todo", priority: "low",
    due_date: "2026-12-22", category: "domestico", project_id: "p1", recurrence: null,
    recurrence_interval: null, google_event_id: null, ...fields,
  }];
  const from = () => {
    const tests: ((r: Record<string, unknown>) => boolean)[] = [];
    let patch: object | null = null;
    let inserted: Record<string, unknown> | null = null;
    const matches = () => {
      const found = inserted ? [inserted] : rows.filter(r => tests.every(t => t(r)));
      if (patch) found.forEach(r => Object.assign(r, patch));
      return found.map(r => ({ ...r }));
    };
    const q = {
      select: () => q,
      eq: (col: string, val: unknown) => { tests.push(r => r[col] === val); return q; },
      neq: (col: string, val: unknown) => { tests.push(r => r[col] !== val); return q; },
      limit: () => q,
      update: (row: object) => { patch = row; return q; },
      insert: (row: object) => { inserted = { id: `t${rows.length + 1}`, ...row }; rows.push(inserted); return q; },
      single: async () => ({ data: matches()[0] ?? null, error: null }),
      then: (resolve: (v: unknown) => void) => resolve({ data: matches(), error: null }),
    };
    return q;
  };
  getCalendarContext.mockResolvedValue({ supabase: { from }, user: { id: "u1" }, providerToken: null, calendarEnabled: false });
  return rows;
}

describe("updateTask recurrence", () => {
  beforeEach(() => {
    revealForTask.mockReset().mockResolvedValue([]);
  });

  const complete = () => updateTask(ID, { status: "done" }, "2026-12-22");

  it("creates one next task when a daily task is completed", async () => {
    const rows = setupTable({ recurrence: "daily" });
    await complete();
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({
      user_id: "u1", title: "Regar plantas", description: null, priority: "low", category: "domestico",
      project_id: "p1", recurrence: "daily", recurrence_interval: null, status: "todo", due_date: "2026-12-23",
    });
  });

  it("does not create a second one when completed again after undo", async () => {
    const rows = setupTable({ recurrence: "daily" });
    await complete();
    await updateTask(ID, { status: "todo" }, "2026-12-22");
    await complete();
    expect(rows).toHaveLength(2);
  });

  it("creates nothing for a task without recurrence", async () => {
    const rows = setupTable({});
    await complete();
    expect(rows).toHaveLength(1);
  });

  it("still completes the task when creating the next one fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    setupTable({ recurrence: "daily" });
    const ctx = await getCalendarContext();
    getCalendarContext.mockReset().mockResolvedValueOnce(ctx).mockRejectedValueOnce(new Error("boom"));
    expect(await complete()).toMatchObject({ task: { status: "done" } });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
