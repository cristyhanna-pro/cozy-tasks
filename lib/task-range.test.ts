import { describe, expect, it } from "vitest";
import { inRange, type TaskRange } from "./task-range";

const ranges = (due: string | null, today = "2026-12-22") =>
  (["today", "week", "all"] as TaskRange[]).filter(r => inRange({ due_date: due }, r, today));

describe("inRange", () => {
  it("overdue is in today and week", () => expect(ranges("2026-12-21")).toEqual(["today", "week", "all"]));
  it("today is in every range", () => expect(ranges("2026-12-22")).toEqual(["today", "week", "all"]));
  it("tomorrow is out of today", () => expect(ranges("2026-12-23")).toEqual(["week", "all"]));
  it("week ends on Sunday", () => {
    expect(ranges("2026-12-27")).toEqual(["week", "all"]);
    expect(ranges("2026-12-28")).toEqual(["all"]);
  });
  it("a Sunday is its own week end", () => expect(ranges("2026-12-28", "2026-12-27")).toEqual(["all"]));
  it("undated is only in all", () => expect(ranges(null)).toEqual(["all"]));
  it("ignores a time suffix", () => expect(ranges("2026-12-22T00:00:00+00:00")).toEqual(["today", "week", "all"]));
});
