import { describe, it, expect } from "vitest";
import * as s from "./stock";

const base = { quantity: 3, days_per_unit: 7, min_quantity: 2, last_counted_on: "2026-12-01", buy_task_id: null, last_notified_on: null };

describe("stock math", () => {
  it("remainingUnits drops one unit per days_per_unit", () => {
    expect(s.remainingUnits(base, "2026-12-01")).toBe(3);
    expect(s.remainingUnits(base, "2026-12-07")).toBe(3);
    expect(s.remainingUnits(base, "2026-12-08")).toBe(2);
    expect(s.remainingUnits(base, "2027-01-30")).toBe(0);
  });
  it("predictedEmptyDate and daysUntilEmpty", () => {
    expect(s.predictedEmptyDate(base)).toBe("2026-12-22");
    expect(s.daysUntilEmpty(base, "2026-12-20")).toBe(2);
    expect(s.daysUntilEmpty(base, "2026-12-25")).toBe(0);
  });
  it("stockStatus thresholds", () => {
    expect(s.stockStatus(base, "2026-12-01")).toBe("ok");
    expect(s.stockStatus(base, "2026-12-08")).toBe("acabando");
    expect(s.stockStatus({ ...base, quantity: 0 }, "2026-12-01")).toBe("acabou");
  });
  it("needsBuyTask only at or below min and without open task", () => {
    expect(s.needsBuyTask(base, "2026-12-01")).toBe(false);
    expect(s.needsBuyTask(base, "2026-12-08")).toBe(true);
    expect(s.needsBuyTask({ ...base, buy_task_id: "t1" }, "2026-12-08")).toBe(false);
    expect(s.needsBuyTask({ ...base, min_quantity: 0, quantity: 1 }, "2026-12-01")).toBe(false);
  });
  it("needsNotification once per day while low", () => {
    expect(s.needsNotification(base, "2026-12-08")).toBe(true);
    expect(s.needsNotification({ ...base, last_notified_on: "2026-12-08" }, "2026-12-08")).toBe(false);
    expect(s.needsNotification({ ...base, last_notified_on: "2026-12-07" }, "2026-12-08")).toBe(true);
    expect(s.needsNotification(base, "2026-12-01")).toBe(false);
  });
  it("buyTaskDueDate never in the past", () => {
    expect(s.buyTaskDueDate(base, "2026-12-08")).toBe("2026-12-22");
    expect(s.buyTaskDueDate(base, "2026-12-30")).toBe("2026-12-30");
  });
  it("observedDaysPerUnit", () => {
    expect(s.observedDaysPerUnit(3, 1, "2026-12-01", "2026-12-11")).toBe(5);
    expect(s.observedDaysPerUnit(3, 5, "2026-12-01", "2026-12-11")).toBeNull();
    expect(s.observedDaysPerUnit(3, 0, "2026-12-01", "2026-12-01")).toBeNull();
    expect(s.observedDaysPerUnit(3, 3, "2026-12-01", "2026-12-11")).toBeNull();
  });
  it("learnedDaysPerUnit averages last 3, rounds, min 1", () => {
    expect(s.learnedDaysPerUnit([5, 6, 10])).toBe(7);
    expect(s.learnedDaysPerUnit([1, 2, 9, 10, 11])).toBe(10);
    expect(s.learnedDaysPerUnit([0.2])).toBe(1);
  });
  it("todayInSaoPaulo uses UTC-3", () => {
    expect(s.todayInSaoPaulo(new Date("2026-12-21T02:30:00Z"))).toBe("2026-12-20");
    expect(s.todayInSaoPaulo(new Date("2026-12-21T12:00:00Z"))).toBe("2026-12-21");
  });
  it("pushBody", () => {
    expect(s.pushBody(["Café"])).toBe("Café");
    expect(s.pushBody(["A", "B", "C", "D", "E"])).toBe("A, B, C +2");
  });

  it("stockFill drains from 1 to 0 over quantity × days_per_unit", () => {
    expect(s.stockFill(base, "2026-12-01")).toBe(1);
    expect(s.stockFill(base, "2026-12-11")).toBeCloseTo(11 / 21);
    expect(s.stockFill(base, "2026-12-22")).toBe(0);
    expect(s.stockFill(base, "2027-03-01")).toBe(0);
    expect(s.stockFill({ ...base, quantity: 0 }, "2026-12-01")).toBe(0);
  });
});
