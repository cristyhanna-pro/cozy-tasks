"use server";

import { revalidatePath } from "next/cache";
import { getCalendarContext } from "@/lib/google/session";
import { addDays, monthKey, trophyState, type GoalCheck } from "@/lib/goals/progress";
import { todayInSaoPaulo } from "@/lib/stock";
import { dateSchema } from "@/lib/validations/stock";
import { goalIndexSchema, goalReportSchema, goalsSchema, type GoalReport } from "@/lib/validations/goals";
import type { GoalMonth } from "@/types/database.types";

export type GoalsState = { months: GoalMonth[]; checks: GoalCheck[] };

type Ctx = NonNullable<Awaited<ReturnType<typeof getCalendarContext>>>;

const NO_AUTH = { error: "Não autenticado" };
const INVALID = { error: "Dados inválidos" };
const LOAD_FAILED = { error: "Erro ao carregar" };
const SAVE_FAILED = { error: "Erro ao salvar" };
const UNAVAILABLE = { error: "Relatório indisponível" };
const DUPLICATE = "23505";

function revalidate() {
  revalidatePath("/dashboard");
  revalidatePath("/conquistas");
}

/** Same window as the goal_checks RLS policy: two days back to one ahead (timezones), São Paulo time. */
function inCheckWindow(day: string): boolean {
  const today = todayInSaoPaulo();
  return day >= addDays(today, -2) && day <= addDays(today, 1);
}

const PAGE = 1000; // PostgREST "Max rows" default

async function loadAllChecks(ctx: Ctx): Promise<GoalCheck[] | null> {
  const all: GoalCheck[] = [];
  // Stops on an empty page, not a short one: a lower server max-rows must not truncate.
  for (let from = 0; ; ) {
    const { data, error } = await ctx.supabase
      .from("goal_checks")
      .select("day, goal_index")
      .eq("user_id", ctx.user.id)
      .order("day")
      .order("goal_index")
      .range(from, from + PAGE - 1);
    if (error) return null;
    if (!data?.length) return all;
    all.push(...data);
    from += data.length;
  }
}

export async function getGoalsState(): Promise<GoalsState | { error: string }> {
  const ctx = await getCalendarContext();
  if (!ctx) return NO_AUTH;

  const [months, checks] = await Promise.all([
    ctx.supabase.from("goal_months").select("*").eq("user_id", ctx.user.id).order("month", { ascending: false }),
    loadAllChecks(ctx),
  ]);
  if (months.error || !checks) return LOAD_FAILED;
  return { months: months.data ?? [], checks };
}

export async function setMonthGoals(today: string, goals: string[]): Promise<{ month: GoalMonth } | { error: string }> {
  const ctx = await getCalendarContext();
  if (!ctx) return NO_AUTH;

  const day = dateSchema.safeParse(today);
  const parsed = goalsSchema.safeParse(goals);
  if (!day.success || !parsed.success) return INVALID;
  // A wrong client clock must not create another month's row.
  const spToday = todayInSaoPaulo();
  if (day.data < addDays(spToday, -1) || day.data > addDays(spToday, 1)) return INVALID;

  const { data, error } = await ctx.supabase
    .from("goal_months")
    .insert({ user_id: ctx.user.id, month: monthKey(day.data), goals: parsed.data })
    .select()
    .single();
  if (error?.code === DUPLICATE) return { error: "Metas deste mês já foram escolhidas" };
  if (error || !data) return SAVE_FAILED;

  revalidate();
  return { month: data };
}

export async function toggleGoalCheck(
  day: string,
  goalIndex: number,
  done: boolean
): Promise<{ ok: true } | { error: string }> {
  const ctx = await getCalendarContext();
  if (!ctx) return NO_AUTH;

  const d = dateSchema.safeParse(day);
  const i = goalIndexSchema.safeParse(goalIndex);
  if (!d.success || !i.success) return INVALID;
  if (!inCheckWindow(d.data)) return { error: "Fora do prazo de 2 dias" };

  const table = ctx.supabase.from("goal_checks");
  // goal_checks has no update policy: plain insert, an existing mark is already what was asked.
  const { error } = done
    ? await table.insert({ user_id: ctx.user.id, day: d.data, goal_index: i.data })
    : await table.delete().eq("user_id", ctx.user.id).eq("day", d.data).eq("goal_index", i.data);
  if (error && !(done && error.code === DUPLICATE)) return SAVE_FAILED;

  revalidate();
  return { ok: true };
}

export async function saveMonthReport(
  month: string,
  report: GoalReport
): Promise<{ month: GoalMonth } | { error: string }> {
  const ctx = await getCalendarContext();
  if (!ctx) return NO_AUTH;

  const m = dateSchema.safeParse(month);
  const parsed = goalReportSchema.safeParse(report);
  if (!m.success || !parsed.success) return INVALID;

  const key = monthKey(m.data);
  const [row, checks] = await Promise.all([
    ctx.supabase.from("goal_months").select("*").eq("user_id", ctx.user.id).eq("month", key).maybeSingle(),
    ctx.supabase
      .from("goal_checks")
      .select("day, goal_index")
      .eq("user_id", ctx.user.id)
      .gte("day", key)
      .lte("day", addDays(key, 30)),
  ]);
  if (row.error || checks.error) return LOAD_FAILED;
  if (!row.data || trophyState(row.data, checks.data ?? [], todayInSaoPaulo()) !== "awaiting_report") return UNAVAILABLE;

  const { data, error } = await ctx.supabase
    .from("goal_months")
    .update({ report: parsed.data, report_written_at: new Date().toISOString() })
    .eq("user_id", ctx.user.id)
    .eq("month", key)
    .select()
    .single();
  if (error || !data) return SAVE_FAILED;

  revalidate();
  return { month: data };
}
