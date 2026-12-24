import { describe, it, expect, vi } from "vitest";

const { getCalendarContext } = vi.hoisted(() => ({ getCalendarContext: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/google/session", () => ({ getCalendarContext }));
vi.mock("@/lib/stock-tasks", () => ({ createBuyTaskForItem: vi.fn(async () => null) }));
vi.mock("@/actions/tasks", () => ({ deleteTask: vi.fn(), updateTask: vi.fn() }));

import { updateStockItem } from "./stock";

const item = {
  id: "i1", user_id: "u1", name: "Carne", category: null, quantity: 3, days_per_unit: 7, min_quantity: 1,
  last_counted_on: "2026-12-20", last_notified_on: null, buy_task_id: null, photo_path: null, emoji: null,
  unit: "un", price: 40, created_at: "", updated_at: "",
};

/** Chainable query fake: every await on a table yields that table's row; records each call. */
function setup() {
  const calls: [string, string, unknown[]][] = [];
  const supabase = {
    from: (table: string) => {
      const q: object = new Proxy({}, {
        get: (_, method: string) => {
          if (method === "then") return (ok: (v: unknown) => unknown) => ok({ data: table === "stock_items" ? item : [], error: null });
          return (...args: unknown[]) => { calls.push([table, method, args]); return q; };
        },
      });
      return q;
    },
  };
  getCalendarContext.mockResolvedValue({ supabase, user: { id: "u1" }, providerToken: null, calendarEnabled: false });
  return calls;
}
const itemUpdate = (calls: [string, string, unknown[]][]) =>
  calls.find(([t, m]) => t === "stock_items" && m === "update")?.[2][0] as Record<string, unknown>;

describe("updateStockItem price", () => {
  it("a new unit drops the old price", async () => {
    const calls = setup();
    await updateStockItem("i1", { unit: "kg", quantity: 1.5, days_per_unit: 5, min_quantity: 0.5 }, "2026-12-24");
    expect(itemUpdate(calls)).toMatchObject({ unit: "kg", price: null });
  });
  it("a new unit keeps a price sent with it", async () => {
    const calls = setup();
    await updateStockItem("i1", { unit: "kg", quantity: 1.5, days_per_unit: 5, min_quantity: 0.5, price: 45.9 }, "2026-12-24");
    expect(itemUpdate(calls)).toMatchObject({ unit: "kg", price: 45.9 });
  });
  it("same unit leaves price alone; null clears it", async () => {
    let calls = setup();
    await updateStockItem("i1", { name: "Carne moída" }, "2026-12-24");
    expect(itemUpdate(calls)).not.toHaveProperty("price");
    calls = setup();
    await updateStockItem("i1", { price: null }, "2026-12-24");
    expect(itemUpdate(calls)).toMatchObject({ price: null });
  });
});
