import { describe, expect, it } from "vitest";
import { caredWeek, todayProgress } from "@/utils/metrics";
import type { Task } from "@/types/database.types";

const NOW = new Date(2026, 11, 21, 15, 0); // 21/12/2026 15:00 local

function task(p: Partial<Task>): Task {
  return { status: "todo", due_date: null, updated_at: new Date(2026, 11, 1).toISOString(), ...p } as Task;
}
const at = (d: number) => new Date(2026, 11, d, 12, 0).toISOString();

describe("todayProgress", () => {
  it("is a free day when nothing is due and nothing was done", () => {
    expect(todayProgress([task({ due_date: "2026-12-25" })], NOW)).toEqual({ done: 0, open: 0, rate: 0, freeDay: true });
  });

  it("counts an overdue task finished today", () => {
    const p = todayProgress([task({ status: "done", due_date: "2026-12-10", updated_at: at(21) })], NOW);
    expect(p).toMatchObject({ done: 1, open: 0, rate: 100, freeDay: false });
  });

  it("counts overdue pending tasks as open and ignores future and cancelled ones", () => {
    const p = todayProgress([
      task({ due_date: "2026-12-20" }),
      task({ due_date: "2026-12-21" }),
      task({ due_date: "2026-12-22" }),
      task({ status: "cancelled", due_date: "2026-12-21" }),
      task({ status: "done", due_date: "2026-12-21", updated_at: at(21) }),
    ], NOW);
    expect(p).toMatchObject({ done: 1, open: 2, rate: 33 });
  });

  it("does not count tasks finished on another day", () => {
    expect(todayProgress([task({ status: "done", due_date: "2026-12-21", updated_at: at(20) })], NOW).done).toBe(0);
  });
});

describe("caredWeek", () => {
  it("marks cared days, gives 2 rest days, leaves today open", () => {
    const w = caredWeek([
      task({ status: "done", updated_at: at(15) }),
      task({ status: "done", updated_at: at(18) }),
      task({ status: "done", updated_at: at(19) }),
    ], NOW);
    expect(w.days.map(d => d.state)).toEqual(["cared", "rest", "rest", "cared", "cared", "open", "today"]);
    expect(w.cared).toBe(3);
  });

  it("marks today cared once a task is done today", () => {
    const w = caredWeek([task({ status: "done", updated_at: at(21) })], NOW);
    expect(w.days[6].state).toBe("cared");
    expect(w.cared).toBe(1);
  });
});
