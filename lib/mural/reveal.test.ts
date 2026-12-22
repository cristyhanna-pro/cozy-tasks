import { describe, it, expect, vi, beforeEach } from "vitest";

const { getPool } = vi.hoisted(() => ({ getPool: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/mural/pool", () => ({ getPool }));

import { assignPhotos } from "./assign";
import type { MuralPhoto } from "./pick";
import { revealForTask } from "./reveal";

const photo = (id: string) => ({ id, theme: "arte" });
const TODAY = "2026-12-21";
const doneToday = { id: "t1", status: "done", due_date: TODAY, updated_at: "2026-12-21T15:00:00Z" };
const pendingToday = { id: "t2", status: "todo", due_date: TODAY, updated_at: "2026-12-20T15:00:00Z" };
const violation = (name: string) => ({ code: "23505", message: `duplicate key value violates unique constraint "${name}"` });

type Row = Record<string, unknown>;

/** `tasksError` fails the tasks read. `errors[i]` is the error of the i-th insert; null/undefined means it succeeds. */
function makeFake({ owned = [] as Row[], tasks = [pendingToday] as Row[], errors = [] as unknown[], tasksError = null as unknown } = {}) {
  const inserted: Row[] = [];
  const db = {
    from(table: string) {
      return {
        select() {
          return {
            eq() {
              const res = table === "tasks" ? { data: tasksError ? null : tasks, error: tasksError } : { data: owned, error: null };
              return Object.assign(Promise.resolve(res), { or: async () => res });
            },
          };
        },
        insert(row: Row) {
          const error = errors[inserted.length] ?? null;
          inserted.push(row);
          return {
            select: () => ({ single: async () => ({ data: error ? null : { id: `c${inserted.length}`, ...row }, error }) }),
          };
        },
      };
    },
  };
  return { db: db as never, inserted };
}

const reveal = (db: never) => revealForTask(db, "u1", "t1", TODAY);

describe("revealForTask", () => {
  beforeEach(() => {
    getPool.mockReturnValue([photo("p1"), photo("p2"), photo("p3")]);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("inserts one card and returns it with its photo", async () => {
    const { db, inserted } = makeFake();
    const cards = await reveal(db);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).toMatchObject({ user_id: "u1", task_id: "t1", golden: false, revealed_on: TODAY, theme: "arte" });
    expect(cards).toHaveLength(1);
    expect(cards[0].photo.id).toBe(inserted[0].photo_id);
  });

  it("task card uses assignPhotos' photo for that task", async () => {
    const pool = getPool() as MuralPhoto[];
    const { db, inserted } = makeFake({
      tasks: [{ ...pendingToday, id: "t2" }, { ...pendingToday, id: "t1" }],
    });
    await reveal(db);
    expect(inserted[0].photo_id).toBe(assignPhotos(pool, new Set(), ["t1", "t2"]).get("t1")!.id);
  });

  it("another open task that sorts earlier keeps its photo", async () => {
    getPool.mockReturnValue([photo("p1")]);
    const { db, inserted } = makeFake({ tasks: [{ ...pendingToday, id: "t1" }, pendingToday] });
    expect(await revealForTask(db, "u1", "t2", TODAY)).toEqual([]);
    expect(inserted).toEqual([]);
  });

  it.each(["done", "cancelled"])("a %s task does not hold a photo back", async status => {
    getPool.mockReturnValue([photo("p1")]);
    const { db, inserted } = makeFake({ tasks: [{ ...pendingToday, id: "t1", status }, pendingToday] });
    await revealForTask(db, "u1", "t2", TODAY);
    expect(inserted[0]).toMatchObject({ task_id: "t2", photo_id: "p1" });
  });

  it("still inserts the task card when the tasks read fails", async () => {
    const { db, inserted } = makeFake({ tasksError: { message: "boom" } });
    expect(await reveal(db)).toHaveLength(1);
    expect(inserted).toHaveLength(1);
    expect(console.error).toHaveBeenCalled();
  });

  it("returns nothing when the task already has a card", async () => {
    const { db, inserted } = makeFake({ errors: [violation("mural_cards_task_uidx")] });
    expect(await reveal(db)).toEqual([]);
    expect(inserted).toHaveLength(1);
  });

  it("adds a golden card when the day closes", async () => {
    const { db } = makeFake({ tasks: [doneToday] });
    const cards = await reveal(db);
    expect(cards).toHaveLength(2);
    expect(cards[1]).toMatchObject({ golden: true, task_id: null, revealed_on: TODAY });
    expect(cards[1].photo_id).not.toBe(cards[0].photo_id);
  });

  it("uses the Sao Paulo day for completion timestamps", async () => {
    // 02:00 UTC on the 22nd is still the 21st in Brazil.
    const { db } = makeFake({ tasks: [{ id: "t1", status: "done", due_date: null, updated_at: "2026-12-22T02:00:00Z" }] });
    expect(await reveal(db)).toHaveLength(2);
  });

  it("returns only the task card when today's golden already exists", async () => {
    const { db } = makeFake({ tasks: [doneToday], errors: [null, violation("mural_cards_golden_uidx")] });
    const cards = await reveal(db);
    expect(cards).toHaveLength(1);
    expect(cards[0].golden).toBe(false);
  });

  it("retries once with another photo on a photo race", async () => {
    const { db, inserted } = makeFake({ errors: [violation("mural_cards_user_id_photo_id_key")] });
    expect(await reveal(db)).toHaveLength(1);
    expect(inserted).toHaveLength(2);
    expect(inserted[1].photo_id).not.toBe(inserted[0].photo_id);
  });

  it("gives up after one retry", async () => {
    const race = violation("mural_cards_user_id_photo_id_key");
    const { db, inserted } = makeFake({ errors: [race, race] });
    expect(await reveal(db)).toEqual([]);
    expect(inserted).toHaveLength(2);
  });

  it("logs other errors without throwing", async () => {
    const { db } = makeFake({ errors: [{ code: "42501", message: "denied" }] });
    expect(await reveal(db)).toEqual([]);
    expect(console.error).toHaveBeenCalled();
  });

  it("does not insert when the pool is exhausted", async () => {
    getPool.mockReturnValue([photo("p1")]);
    const { db, inserted } = makeFake({ owned: [{ photo_id: "p1", theme: "arte" }], tasks: [doneToday] });
    expect(await reveal(db)).toEqual([]);
    expect(inserted).toEqual([]);
  });
});
