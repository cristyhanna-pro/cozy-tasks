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
