import { describe, it, expect } from "vitest";
import { nextDueDate } from "./recurrence";

const TODAY = "2026-12-22";

describe("nextDueDate", () => {
  it.each([
    ["2026-12-22", "daily", null, TODAY, "2026-12-23"],
    ["2026-12-22", "weekly", null, TODAY, "2026-12-29"],
    ["2026-01-31", "monthly", null, "2026-01-31", "2026-02-28"],
    ["2026-12-22", "custom", 3, TODAY, "2026-12-25"],
    [null, "daily", null, TODAY, "2026-12-23"],
    ["2026-12-10", "daily", null, TODAY, "2026-12-23"],
    // Catching up several months keeps the original day of month.
    ["2026-01-31", "monthly", null, "2026-03-01", "2026-03-31"],
    ["2026-12-22", "weekdays", null, TODAY, "2026-12-23"],
    // Friday goes to Monday.
    ["2026-12-25", "weekdays", null, "2026-12-25", "2026-12-28"],
    // Done late on Saturday: next is Monday.
    ["2026-12-25", "weekdays", null, "2026-12-26", "2026-12-28"],
    // A zero interval must not loop forever.
    ["2026-12-22", "custom", 0, TODAY, "2026-12-23"],
  ] as const)("%s %s (%s) on %s gives %s", (due, recurrence, interval, today, expected) => {
    expect(nextDueDate(due, recurrence, interval, today)).toBe(expected);
  });
});
