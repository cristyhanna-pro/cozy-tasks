import { describe, it, expect, vi, beforeEach } from "vitest";

const { getCalendarContext, todayInSaoPaulo } = vi.hoisted(() => ({
  getCalendarContext: vi.fn(),
  todayInSaoPaulo: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/google/session", () => ({ getCalendarContext }));
vi.mock("@/lib/stock", () => ({ todayInSaoPaulo }));

import { getGoalsState, saveMonthReport, setMonthGoals, toggleGoalCheck } from "./goals";
import { addDays } from "@/lib/goals/progress";

const REPORT = { dificil: "a", mudou: "b", orgulho: "c" };

/** Chainable query fake: every builder call is recorded, awaiting it yields the next queued result for the table. */
function setup(results: Record<string, { data?: unknown; error?: { code?: string; message: string } | null }[]> = {}) {
  const calls: [string, string, unknown[]][] = [];
  const supabase = {
    from: (table: string) => {
      const q: object = new Proxy({}, {
        get: (_, method: string) => {
          if (method === "then") {
            const res = { data: null, error: null, ...results[table]?.shift() };
            return (ok: (v: unknown) => unknown) => ok(res);
          }
          return (...args: unknown[]) => { calls.push([table, method, args]); return q; };
        },
      });
      return q;
    },
  };
  getCalendarContext.mockResolvedValue({ supabase, user: { id: "u1" } });
  const called = (method: string) => calls.filter((c) => c[1] === method).map((c) => c[2]);
  return { called };
}

const november = Array.from({ length: 30 }, (_, i) => addDays("2026-11-01", i))
  .flatMap((day) => [0, 1, 2].map((goal_index) => ({ day, goal_index })));
const monthRow = { month: "2026-11-01", report_written_at: null };

beforeEach(() => {
  getCalendarContext.mockReset();
  todayInSaoPaulo.mockReturnValue("2026-12-22");
});

describe("toggleGoalCheck", () => {
  it.each(["2026-12-19", "2026-12-24"])("rejects %s without writing", async (day) => {
    const { called } = setup();
    expect(await toggleGoalCheck(day, 0, true)).toEqual({ error: "Fora do prazo de 2 dias" });
    expect(called("insert")).toEqual([]);
  });

  it.each(["2026-12-20", "2026-12-23"])("inserts %s", async (day) => {
    const { called } = setup();
    expect(await toggleGoalCheck(day, 0, true)).toEqual({ ok: true });
    expect(called("insert")).toEqual([[{ user_id: "u1", day, goal_index: 0 }]]);
  });

  it("treats a duplicate mark as ok and other errors as generic", async () => {
    setup({ goal_checks: [{ error: { code: "23505", message: "dup" } }, { error: { message: "rls" } }] });
    expect(await toggleGoalCheck("2026-12-22", 0, true)).toEqual({ ok: true });
    expect(await toggleGoalCheck("2026-12-22", 0, true)).toEqual({ error: "Erro ao salvar" });
  });

  it("deletes only the matching row when unmarking", async () => {
    const { called } = setup();
    expect(await toggleGoalCheck("2026-12-22", 2, false)).toEqual({ ok: true });
    expect(called("delete")).toHaveLength(1);
    expect(called("eq")).toEqual([["user_id", "u1"], ["day", "2026-12-22"], ["goal_index", 2]]);
  });

  it("rejects an unknown goal index", async () => {
    setup();
    expect(await toggleGoalCheck("2026-12-22", 3, true)).toEqual({ error: "Dados inválidos" });
  });
});

describe("setMonthGoals", () => {
  it("rejects 2 goals", async () => {
    setup();
    expect(await setMonthGoals("2026-12-22", ["a", "b"])).toEqual({ error: "Dados inválidos" });
  });

  it("creates the month row with trimmed goals", async () => {
    const month = { month: "2026-12-01" };
    const { called } = setup({ goal_months: [{ data: month }] });
    expect(await setMonthGoals("2026-12-22", [" a ", "b", "c"])).toEqual({ month });
    expect(called("insert")).toEqual([[{ user_id: "u1", month: "2026-12-01", goals: ["a", "b", "c"] }]]);
  });

  it.each(["2026-12-20", "2026-12-24"])("rejects the client day %s", async (today) => {
    const { called } = setup();
    expect(await setMonthGoals(today, ["a", "b", "c"])).toEqual({ error: "Dados inválidos" });
    expect(called("insert")).toEqual([]);
  });

  it("reports an existing month", async () => {
    setup({ goal_months: [{ error: { code: "23505", message: "dup" } }] });
    expect(await setMonthGoals("2026-12-22", ["a", "b", "c"])).toEqual({
      error: "Metas deste mês já foram escolhidas",
    });
  });
});

describe("saveMonthReport", () => {
  const unavailable = { error: "Relatório indisponível" };

  it("rejects a month that is not perfect", async () => {
    const { called } = setup({ goal_months: [{ data: monthRow }], goal_checks: [{ data: november.slice(1) }] });
    expect(await saveMonthReport("2026-11-01", REPORT, "2026-12-22")).toEqual(unavailable);
    expect(called("update")).toEqual([]);
  });

  it("rejects an already written report", async () => {
    const written = { ...monthRow, report_written_at: "2026-12-01T10:00:00Z" };
    setup({ goal_months: [{ data: written }], goal_checks: [{ data: november }] });
    expect(await saveMonthReport("2026-11-01", REPORT, "2026-12-22")).toEqual(unavailable);
  });

  it("rejects a perfect month still running in Sao Paulo, whatever the client says", async () => {
    todayInSaoPaulo.mockReturnValue("2026-11-30");
    const { called } = setup({ goal_months: [{ data: monthRow }], goal_checks: [{ data: november }] });
    expect(await saveMonthReport("2026-11-01", REPORT, "2026-12-22")).toEqual(unavailable);
    expect(called("update")).toEqual([]);
  });

  it("saves both columns for a perfect ended month", async () => {
    const saved = { ...monthRow, report: REPORT };
    const { called } = setup({
      goal_months: [{ data: monthRow }, { data: saved }],
      goal_checks: [{ data: november }],
    });
    expect(await saveMonthReport("2026-11-01", REPORT, "2026-12-22")).toEqual({ month: saved });
    expect(called("update")).toEqual([[{ report: REPORT, report_written_at: expect.any(String) }]]);
  });
});

describe("getGoalsState", () => {
  it("concatenates check pages until a short one", async () => {
    const first = Array.from({ length: 1000 }, (_, i) => ({ day: addDays("2025-01-01", i), goal_index: 0 }));
    const { called } = setup({ goal_months: [{ data: [monthRow] }], goal_checks: [{ data: first }, { data: november }] });
    expect(await getGoalsState()).toEqual({ months: [monthRow], checks: [...first, ...november] });
    expect(called("range")).toEqual([[0, 999], [1000, 1999]]);
  });

  it("propagates an error from a later page", async () => {
    const first = Array.from({ length: 1000 }, () => ({ day: "2026-11-01", goal_index: 0 }));
    setup({ goal_checks: [{ data: first }, { error: { message: "boom" } }] });
    expect(await getGoalsState()).toEqual({ error: "Erro ao carregar" });
  });

  it("requires a session", async () => {
    getCalendarContext.mockResolvedValue(null);
    expect(await getGoalsState()).toEqual({ error: "Não autenticado" });
  });
});
