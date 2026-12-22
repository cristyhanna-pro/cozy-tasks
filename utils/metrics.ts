import { format, subDays } from "date-fns";
import type { Task } from "@/types/database.types";

export type DailyState = "Em Latência" | "Em Movimento" | "Ritmo Alto" | "Dia Fechado";

export interface DayMetrics {
  date: string;
  total: number;
  completed: number;
  rate: number;
  hitGoal: boolean;
}

export interface MetricsResult {
  dailyRate: number;
  dailyState: DailyState;
  last7Days: DayMetrics[];
  weeklyAvg: number;
  weeklyDelta: number;
  currentStreak: number;
  completedDaysMap: Map<string, DayMetrics>;
}

export function toDailyState(rate: number): DailyState {
  if (rate >= 100) return "Dia Fechado";
  if (rate >= 70)  return "Ritmo Alto";
  if (rate >= 40)  return "Em Movimento";
  return "Em Latência";
}

export function computeMetrics(tasks: Task[], consistencyGoal = 70): MetricsResult {
  const today = format(new Date(), "yyyy-MM-dd");

  // Build day bucket map from due_date
  const dayBucket = new Map<string, { total: number; completed: number }>();
  for (const task of tasks) {
    const key = task.due_date?.slice(0, 10);
    if (!key) continue;
    const e = dayBucket.get(key) ?? { total: 0, completed: 0 };
    e.total++;
    if (task.status === "done") e.completed++;
    dayBucket.set(key, e);
  }

  function metricsForDay(date: string): DayMetrics {
    const e = dayBucket.get(date);
    const total = e?.total ?? 0;
    const completed = e?.completed ?? 0;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { date, total, completed, rate, hitGoal: total > 0 && rate >= consistencyGoal };
  }

  const todayM = metricsForDay(today);

  const last7Days: DayMetrics[] = Array.from({ length: 7 }, (_, i) =>
    metricsForDay(format(subDays(new Date(), 6 - i), "yyyy-MM-dd"))
  );

  const activeLast7 = last7Days.filter(d => d.total > 0);
  const weeklyAvg = activeLast7.length === 0 ? 0 : Math.round(
    activeLast7.reduce((s, d) => s + d.rate, 0) / activeLast7.length
  );

  const prev7Days = Array.from({ length: 7 }, (_, i) =>
    metricsForDay(format(subDays(new Date(), 13 - i), "yyyy-MM-dd"))
  );
  const activePrev7 = prev7Days.filter(d => d.total > 0);
  const prevAvg = activePrev7.length === 0 ? 0 : Math.round(
    activePrev7.reduce((s, d) => s + d.rate, 0) / activePrev7.length
  );

  let currentStreak = 0;
  let check = subDays(new Date(), 1);
  while (true) {
    const m = metricsForDay(format(check, "yyyy-MM-dd"));
    if (m.hitGoal) { currentStreak++; check = subDays(check, 1); }
    else break;
  }

  const completedDaysMap = new Map<string, DayMetrics>();
  for (const [date] of dayBucket) completedDaysMap.set(date, metricsForDay(date));

  return {
    dailyRate: todayM.rate,
    dailyState: toDailyState(todayM.rate),
    last7Days,
    weeklyAvg,
    weeklyDelta: weeklyAvg - prevAvg,
    currentStreak,
    completedDaysMap,
  };
}

// ── Progresso justo do dia + semana com folga ──────────────────────────────
// shortcut: tasks has no completed_at, so a done task's updated_at stands in for the
// completion date; editing a done task later moves it. Add completed_at if that matters.

function localDay(iso: string): string {
  return format(new Date(iso), "yyyy-MM-dd");
}

function doneOn(task: Task, day: string): boolean {
  return task.status === "done" && localDay(task.updated_at) === day;
}

export interface TodayProgress {
  done: number;     // concluídas hoje (qualquer data de vencimento)
  open: number;     // pendentes vencendo hoje ou atrasadas
  rate: number;     // done / (done + open)
  freeDay: boolean; // nada pendente para hoje e nada feito: dia livre, não "0%"
}

export function todayProgress(tasks: Task[], now = new Date()): TodayProgress {
  const today = format(now, "yyyy-MM-dd");
  let done = 0;
  let open = 0;
  for (const t of tasks) {
    if (doneOn(t, today)) done++;
    else if (t.status !== "done" && t.status !== "cancelled" && t.due_date && t.due_date.slice(0, 10) <= today) open++;
  }
  const total = done + open;
  return { done, open, rate: total === 0 ? 0 : Math.round((done / total) * 100), freeDay: total === 0 };
}

export type DayCare = "cared" | "rest" | "today" | "open";

export const REST_DAYS_PER_WEEK = 2;

export interface CaredWeek {
  days: { date: string; state: DayCare }[]; // últimos 7 dias, terminando hoje
  cared: number;
}

// Um dia "cuidado" = pelo menos 1 tarefa concluída. Até 2 dias sem nada (os mais recentes) viram folga.
export function caredWeek(tasks: Task[], now = new Date()): CaredWeek {
  const caredDays = new Set<string>();
  for (const t of tasks) if (t.status === "done") caredDays.add(localDay(t.updated_at));

  let restLeft = REST_DAYS_PER_WEEK;
  // Built from today backwards, so rest goes to the latest missed days.
  const days = Array.from({ length: 7 }, (_, ago) => {
    const date = format(subDays(now, ago), "yyyy-MM-dd");
    let state: DayCare;
    if (caredDays.has(date)) state = "cared";
    else if (ago === 0) state = "today";
    else if (restLeft > 0) { restLeft--; state = "rest"; }
    else state = "open";
    return { date, state };
  }).reverse();
  return { days, cared: days.filter(d => d.state === "cared").length };
}
