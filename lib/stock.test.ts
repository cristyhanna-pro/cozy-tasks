import { describe, it, expect } from "vitest";
import * as s from "./stock";

const base = { quantity: 3, days_per_unit: 7, min_quantity: 2, last_counted_on: "2026-12-01", buy_task_id: null, last_notified_on: null };

describe("stock math", () => {
  it("remainingUnits is continuous; whole-unit display matches the old stepped count", () => {
    expect(s.remainingUnits(base, "2026-12-01")).toBe(3);
    expect(s.remainingUnits(base, "2026-12-07")).toBeCloseTo(3 - 6 / 7);
    expect(s.formatQty(s.remainingUnits(base, "2026-12-07"), "un")).toBe("3");
    expect(s.formatQty(s.remainingUnits(base, "2026-12-08"), "un")).toBe("2");
    expect(s.remainingUnits(base, "2027-01-30")).toBe(0);
  });
  it("status days unchanged for whole-unit items", () => {
    expect(s.stockStatus(base, "2026-12-07")).toBe("ok");
    expect(s.stockStatus(base, "2026-12-21")).toBe("acabando");
    expect(s.stockStatus(base, "2026-12-22")).toBe("acabou");
  });
  it("last unit quase no fim warns even with min 0; kg does not", () => {
    const tube = { ...base, quantity: 0.15, min_quantity: 0, unit: "un" as const };
    expect(s.stockStatus(tube, "2026-12-01")).toBe("acabando");
    expect(s.needsBuyTask(tube, "2026-12-01")).toBe(true);
    expect(s.stockStatus({ ...tube, quantity: 0.5 }, "2026-12-01")).toBe("ok");
    expect(s.stockStatus({ ...tube, quantity: 1.15 }, "2026-12-01")).toBe("ok");
    expect(s.stockStatus({ ...tube, unit: "kg" as const }, "2026-12-01")).toBe("ok");
  });
  it("decimal kg drains smoothly", () => {
    const meat = { ...base, quantity: 1.5, days_per_unit: 10, min_quantity: 0.5 };
    expect(s.remainingUnits(meat, "2026-12-04")).toBeCloseTo(1.2);
    expect(s.stockStatus(meat, "2026-12-11")).toBe("acabando");
    expect(s.predictedEmptyDate(meat)).toBe("2026-12-16");
    expect(s.predictedEmptyDate({ ...meat, quantity: 0.15, days_per_unit: 7 })).toBe("2026-12-03");
  });
  it("formatQty and parseQty", () => {
    expect(s.formatQty(2.0000001, "un")).toBe("2");
    expect(s.formatQty(0.15, "un")).toBe("1");
    expect(s.formatQty(0, "un")).toBe("0");
    expect(s.formatQty(1.5, "kg")).toBe("1,5");
    expect(s.formatQty(1.857142, "L")).toBe("1,86");
    expect(s.formatNumber(0.15)).toBe("0,15");
    expect(s.parseQty(s.formatNumber(1000))).toBe(1000);
    expect(s.parseQty("1,5")).toBe(1.5);
    expect(s.parseQty("45,90")).toBe(45.9);
    expect(s.parsePrice("45,90")).toBe(45.9);
    expect(s.parsePrice("45.9")).toBe(45.9);
    expect(s.parsePrice("1.200")).toBe(1200);
    expect(s.parsePrice("1.200,50")).toBe(1200.5);
    expect(s.parsePrice("R$ 12,00")).toBe(12);
    expect(s.parsePrice("")).toBeNaN();
    expect(s.parseQty(" 2 ")).toBe(2);
    expect(s.parseQty("")).toBeNaN();
    expect(s.parseQty("abc")).toBeNaN();
  });
  it("openLevel of the opened unit", () => {
    expect(s.openLevel(2)).toBe("cheio");
    expect(s.openLevel(1.8)).toBe("cheio");
    expect(s.openLevel(1.5)).toBe("metade");
    expect(s.openLevel(0.15)).toBe("quase");
    expect(s.openLevel(0)).toBe("acabou");
    expect(s.openLevel(3 - 21 / 7)).toBe("acabou");
  });
  it("levelQuantity keeps closed units", () => {
    expect(s.levelQuantity(2.4, "metade")).toBe(2.5);
    expect(s.levelQuantity(2, "cheio")).toBe(2);
    expect(s.levelQuantity(3, "quase")).toBe(2.15);
    expect(s.levelQuantity(0, "quase")).toBe(0.15);
    expect(s.levelQuantity(0, "cheio")).toBe(1);
    expect(s.levelQuantity(2.4, "acabou")).toBe(2);
    expect(s.levelQuantity(0.15, "acabou")).toBe(0);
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
  it("monthlyCost and the stock total", () => {
    expect(s.monthlyCost({ price: 45, days_per_unit: 5 })).toBe(270);
    expect(s.monthlyCost({ price: null, days_per_unit: 5 })).toBeNull();
    expect(s.monthlyCost({ price: 0, days_per_unit: 5 })).toBe(0);
    expect(s.stockMonthlyTotal([
      { price: 45, days_per_unit: 5 },
      { price: 12, days_per_unit: 30 },
      { price: null, days_per_unit: 7 },
    ])).toEqual({ total: 282, missing: 1 });
    expect(s.formatBRL(269.6).replace(/\s/g, " ")).toBe("R$ 270");
    expect(s.formatBRL(1234.4).replace(/\s/g, " ")).toBe("R$ 1.234");
  });
  it("pushBody", () => {
    expect(s.pushBody(["Café"])).toBe("Café");
    expect(s.pushBody(["A", "B", "C", "D", "E"])).toBe("A, B, C +2");
  });
});
