import { describe, expect, it } from "vitest";
import { pinHeight, splitHome } from "./home";
import type { Task } from "@/types/database.types";

const TODAY = "2026-03-10";
const dayOf = (iso: string) => iso.slice(0, 10);
const task = (id: string, status: string, due: string | null, updated = `${TODAY}T12:00:00Z`) =>
  ({ id, status, due_date: due, updated_at: updated }) as Task;
const ids = (ts: Task[]) => ts.map(t => t.id);
const split = (tasks: Task[]) => splitHome(tasks, TODAY, dayOf);

describe("splitHome", () => {
  it("returns empty lists for no tasks", () => {
    expect(split([])).toEqual({ feed: [], later: [] });
  });

  it("puts overdue and due-today pending tasks in the feed", () => {
    const r = split([task("late", "todo", "2026-03-08"), task("today", "in_progress", TODAY)]);
    expect(ids(r.feed)).toEqual(["late", "today"]);
    expect(r.later).toEqual([]);
  });

  it("puts tasks due tomorrow or undated in later", () => {
    const r = split([task("tomorrow", "todo", "2026-03-11"), task("undated", "todo", null)]);
    expect(r.feed).toEqual([]);
    expect(ids(r.later)).toEqual(["tomorrow", "undated"]);
  });

  it("keeps a task done today in the feed even with a future due date", () => {
    expect(ids(split([task("done", "done", "2026-03-20")]).feed)).toEqual(["done"]);
  });

  it("drops a task done yesterday", () => {
    expect(split([task("old", "done", TODAY, "2026-03-09T12:00:00Z")])).toEqual({ feed: [], later: [] });
  });

  it("drops cancelled tasks", () => {
    expect(split([task("c", "cancelled", TODAY), task("c2", "cancelled", null)])).toEqual({ feed: [], later: [] });
  });

  it("orders pending (oldest overdue first) before done", () => {
    const r = split([
      task("done", "done", TODAY),
      task("today", "todo", TODAY),
      task("oldest", "todo", "2026-03-01"),
      task("late", "todo", "2026-03-08"),
    ]);
    expect(ids(r.feed)).toEqual(["oldest", "late", "today", "done"]);
  });
});

describe("pinHeight", () => {
  it("is stable and always one of the five heights", () => {
    for (let i = 0; i < 12; i++) {
      const h = pinHeight(i, "Lavar roupa");
      expect(h).toBe(pinHeight(i, "Lavar roupa"));
      expect([150, 190, 130, 170, 210]).toContain(h);
    }
  });
});
