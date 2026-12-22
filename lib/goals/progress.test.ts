import { describe, expect, it } from "vitest";
import {
  TROPHIES, MONTH_NAMES_PT, addDays, dayDone, dayState, isPerfectMonth, medalWeeks, monthKey,
  startDays, trophyState, weekDots, windowPending, type GoalCheck,
} from "./progress";

const full = (day: string): GoalCheck[] => [0, 1, 2].map((goal_index) => ({ day, goal_index }));
const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));
const today = "2026-12-22";

describe("metas progress", () => {
  it("monthKey and addDays", () => {
    expect(monthKey(today)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("dayDone needs all 3", () => {
    expect(dayDone(full(today).slice(0, 2), today)).toBe(false);
    expect(dayDone(full(today), today)).toBe(true);
  });

  it("dayState", () => {
    const one = full(today).slice(0, 1);
    expect(dayState(one, "2026-12-23", today)).toBe("future");
    expect(dayState(one, today, today)).toBe("today");
    expect(dayState(one, "2026-12-21", today)).toBe("pending");
    expect(dayState(one, "2026-12-20", today)).toBe("pending");
    expect(dayState(one, "2026-12-19", today)).toBe("failed");
    expect(dayState(full("2026-12-19"), "2026-12-19", today)).toBe("done");
  });

  it("weekDots runs Monday to Sunday, also when today is Sunday", () => {
    const dots = weekDots([], today);
    expect(dots).toHaveLength(7);
    expect(dots[0].date).toBe("2026-12-21");
    expect(dots[6].date).toBe("2026-12-27");
    expect(weekDots([], "2026-12-27")[0].date).toBe("2026-12-21");
  });

  it("medalWeeks spans months", () => {
    const checks = range("2026-12-28", 7).flatMap(full);
    expect(medalWeeks(checks)).toEqual(["2026-12-28"]);
    expect(medalWeeks(checks.filter((c) => !(c.day === "2026-12-30" && c.goal_index === 0)))).toEqual([]);
    expect(medalWeeks([...range("2027-01-04", 7).flatMap(full), ...checks])).toEqual(["2026-12-28", "2027-01-04"]);
  });

  it("isPerfectMonth handles leap February", () => {
    const feb = range("2028-02-01", 29).flatMap(full);
    expect(isPerfectMonth(feb, "2028-02-01")).toBe(true);
    expect(isPerfectMonth(feb.filter((c) => c.day !== "2028-02-29"), "2028-02-01")).toBe(false);
  });

  it("trophyState", () => {
    const checks = range("2026-12-01", 31).flatMap(full);
    const open = { month: "2026-12-01", report_written_at: null };
    const written = { ...open, report_written_at: "2027-01-01T10:00:00Z" };
    expect(trophyState(open, checks, "2026-12-31")).toBe("none");
    expect(trophyState(open, checks, "2027-01-01")).toBe("awaiting_report");
    expect(trophyState(written, checks, "2027-01-01")).toBe("won");
    expect(trophyState(open, checks.slice(1), "2027-01-01")).toBe("none");
  });

  it("trophyState keeps the trophy after the report, even if a day is unchecked", () => {
    const written = { month: "2026-12-01", report_written_at: "2027-01-01T10:00:00Z" };
    const checks = range("2026-12-01", 31).flatMap(full).slice(0, -1);
    expect(trophyState(written, checks, "2027-01-02")).toBe("won");
  });

  it("windowPending lists the last two unfinished days, newest first", () => {
    expect(windowPending([...full("2026-12-21"), ...full("2026-12-20").slice(0, 2)], today)).toEqual(["2026-12-20"]);
    expect(windowPending([], today)).toEqual(["2026-12-21", "2026-12-20"]);
  });

  it("days before the goals were chosen are failed, not pending", () => {
    const starts = { "2026-12-01": "2026-12-22" };
    expect(dayState([], "2026-12-21", today, starts)).toBe("failed");
    expect(dayState(full("2026-12-21"), "2026-12-21", today, starts)).toBe("failed");
    expect(dayState([], today, today, starts)).toBe("today");
    expect(windowPending([], today, starts)).toEqual([]);
    expect(windowPending([], "2026-12-23", starts)).toEqual(["2026-12-22"]);
  });

  it("a month without goals has no pending days", () => {
    expect(dayState([], "2026-12-31", "2027-01-01", {})).toBe("failed");
    expect(dayState([], "2027-01-01", "2027-01-01", {})).toBe("today");
  });

  it("weekDots states", () => {
    const states = (starts?: Record<string, string>) =>
      weekDots(full("2026-12-22"), "2026-12-24", starts).map((d) => d.state);
    expect(states()).toEqual(["failed", "done", "pending", "today", "future", "future", "future"]);
    expect(states({ "2026-12-01": "2026-12-23" })).toEqual(
      ["failed", "failed", "pending", "today", "future", "future", "future"],
    );
  });

  it("startDays uses the Sao Paulo calendar date", () => {
    expect(startDays([{ month: "2026-12-01", created_at: "2026-12-22T02:30:00+00:00" }])).toEqual({
      "2026-12-01": "2026-12-21",
    });
  });

  it("constants", () => {
    expect(TROPHIES).toHaveLength(12);
    expect(TROPHIES[11]).toEqual({ month: 12, name: "Estrela", color: "#E6B84E" });
    expect(MONTH_NAMES_PT).toHaveLength(12);
    expect([MONTH_NAMES_PT[0], MONTH_NAMES_PT[11]]).toEqual(["Janeiro", "Dezembro"]);
  });
});
