import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/google/calendar", () => ({ createCalendarEvent: vi.fn(async () => "ev1") }));

import { createBuyTaskForItem } from "@/lib/stock-tasks";
import { createCalendarEvent } from "@/lib/google/calendar";
import type { StockItem } from "@/types/database.types";

const item = { id: "i1", user_id: "u1", name: "Café" } as StockItem;

function makeFake(claimResult: { data: unknown; error: unknown }) {
  const calls = { inserted: { tasks: [] as unknown[] }, deleted: { tasks: [] as string[] }, updated: { tasks: [] as unknown[] } };
  const db = {
    from(table: string) {
      return {
        insert(row: unknown) {
          calls.inserted.tasks.push(row);
          return { select: () => ({ single: async () => ({ data: { id: "t1", ...(row as object) }, error: null }) }) };
        },
        update(row: unknown) {
          if (table === "tasks") {
            calls.updated.tasks.push(row);
            return { eq: async () => ({ error: null }) };
          }
          return { eq: () => ({ is: () => ({ select: async () => claimResult }) }) };
        },
        delete() {
          return { eq: async (_c: string, id: string) => { calls.deleted.tasks.push(id); return { error: null }; } };
        },
      };
    },
  };
  return { db: db as never, calls };
}

describe("createBuyTaskForItem", () => {
  it("creates task, claims item and returns id", async () => {
    const { db, calls } = makeFake({ data: [{ id: "i1" }], error: null });
    expect(await createBuyTaskForItem(db, item, "2026-12-22", { token: null, enabled: false })).toBe("t1");
    expect(calls.inserted.tasks[0]).toMatchObject({ user_id: "u1", title: "Comprar Café", category: "domestico", priority: "medium", status: "todo", due_date: "2026-12-22" });
  });
  it("deletes the new task when the claim updates 0 rows", async () => {
    const { db, calls } = makeFake({ data: [], error: null });
    expect(await createBuyTaskForItem(db, item, "2026-12-22", { token: null, enabled: false })).toBeNull();
    expect(calls.deleted.tasks).toEqual(["t1"]);
  });
  it("syncs to calendar when enabled and token set", async () => {
    const { db, calls } = makeFake({ data: [{ id: "i1" }], error: null });
    await createBuyTaskForItem(db, item, "2026-12-22", { token: "tok", enabled: true });
    expect(createCalendarEvent).toHaveBeenCalled();
    expect(calls.updated.tasks).toEqual([{ google_event_id: "ev1" }]);
  });
});
