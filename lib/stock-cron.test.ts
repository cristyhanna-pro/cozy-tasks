import { describe, it, expect, afterEach, vi } from "vitest";
import type { StockItem } from "@/types/database.types";
import { isAuthorizedCron, planStockRun } from "./stock-cron";

const item = (o: Partial<StockItem>) =>
  ({ id: "i", user_id: "u1", name: "Cafe", quantity: 1, days_per_unit: 7, min_quantity: 2, last_counted_on: "2026-12-01",
     buy_task_id: null, last_notified_on: null, ...o }) as StockItem;
const req = (auth?: string) => new Request("http://x/api/cron/stock", { headers: auth ? { authorization: auth } : {} });

describe("planStockRun", () => {
  it("groups per user and skips ok, claimed and already-notified items", () => {
    const today = "2026-12-21";
    const plans = planStockRun(
      [
        item({ id: "a" }),
        item({ id: "b", buy_task_id: "t", last_notified_on: today }),
        item({ id: "c", quantity: 99 }),
        item({ id: "d", user_id: "u2" }),
      ],
      today,
    );
    expect(plans.get("u1")!.toTask.map((i) => i.id)).toEqual(["a"]);
    expect(plans.get("u1")!.toNotify.map((i) => i.id)).toEqual(["a"]);
    expect(plans.get("u2")!.toNotify.map((i) => i.id)).toEqual(["d"]);
  });
});

describe("isAuthorizedCron", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("accepts only the exact bearer secret", () => {
    vi.stubEnv("CRON_SECRET", "s3");
    expect(isAuthorizedCron(req("Bearer s3"))).toBe(true);
    expect(isAuthorizedCron(req())).toBe(false);
    expect(isAuthorizedCron(req("Bearer nope"))).toBe(false);
  });
  it("rejects everything when the secret is unset or empty", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(isAuthorizedCron(req("Bearer "))).toBe(false);
    vi.stubEnv("CRON_SECRET", undefined as unknown as string);
    expect(isAuthorizedCron(req("Bearer undefined"))).toBe(false);
  });
});
