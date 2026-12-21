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
