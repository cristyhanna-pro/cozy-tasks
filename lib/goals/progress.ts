// Client-safe: no server imports. Days are "YYYY-MM-DD" strings, date math in UTC.
import { todayInSaoPaulo } from "@/lib/stock";

export type GoalCheck = { day: string; goal_index: number };
export type DayState = "done" | "pending" | "failed" | "today" | "future";

/** Month key -> São Paulo day its goals were chosen. Earlier days, and months without goals, can't be marked. */
export type StartDays = Record<string, string>;

const GOALS_PER_DAY = 3;

export const TROPHIES: { month: number; name: string; color: string }[] = [
  { month: 1, name: "Aurora", color: "#E8A0BF" },
  { month: 2, name: "Maré", color: "#4A90A4" },
  { month: 3, name: "Folha", color: "#6B9E5A" },
  { month: 4, name: "Orvalho", color: "#8EC5D6" },
  { month: 5, name: "Brisa", color: "#A8D5BA" },
  { month: 6, name: "Fogueira", color: "#E07A3F" },
  { month: 7, name: "Neblina", color: "#9AA5B1" },
  { month: 8, name: "Vento", color: "#7FA7C9" },
  { month: 9, name: "Flor", color: "#D98BB5" },
  { month: 10, name: "Raiz", color: "#8B5E3C" },
  { month: 11, name: "Chuva", color: "#5B7DB1" },
  { month: 12, name: "Estrela", color: "#E6B84E" },
];

export const MONTH_NAMES_PT: string[] = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const utc = (day: string) => new Date(`${day}T00:00:00Z`);

export function addDays(day: string, n: number): string {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function monthKey(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

const mondayOf = (day: string) => addDays(day, -((utc(day).getUTCDay() + 6) % 7));

export function startDays(months: { month: string; created_at: string }[]): StartDays {
  return Object.fromEntries(months.map((m) => [m.month, todayInSaoPaulo(new Date(m.created_at))]));
}

// Cached by array identity: a checks array must not be mutated after it is first read.
const byDay = new WeakMap<GoalCheck[], Map<string, Set<number>>>();

export function dayDone(checks: GoalCheck[], day: string): boolean {
  let index = byDay.get(checks);
  if (!index) {
    index = new Map();
    for (const c of checks) index.set(c.day, (index.get(c.day) ?? new Set()).add(c.goal_index));
    byDay.set(checks, index);
  }
  return (index.get(day)?.size ?? 0) >= GOALS_PER_DAY;
}

export function dayState(checks: GoalCheck[], day: string, today: string, starts?: StartDays): DayState {
  if (day > today) return "future";
  const start = starts?.[monthKey(day)];
  if (starts && day < today && (!start || day < start)) return "failed";
  if (dayDone(checks, day)) return "done";
  if (day === today) return "today";
  return day >= addDays(today, -2) ? "pending" : "failed";
}

export function weekDots(checks: GoalCheck[], today: string, starts?: StartDays): { date: string; state: DayState }[] {
  const monday = mondayOf(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { date, state: dayState(checks, date, today, starts) };
  });
}

export function medalWeeks(checks: GoalCheck[]): string[] {
  const mondays = new Set(checks.map((c) => mondayOf(c.day)));
  return [...mondays]
    .filter((monday) => Array.from({ length: 7 }, (_, i) => addDays(monday, i)).every((d) => dayDone(checks, d)))
    .sort();
}

export function isPerfectMonth(checks: GoalCheck[], month: string): boolean {
  for (let day = monthKey(month); monthKey(day) === monthKey(month); day = addDays(day, 1)) {
    if (!dayDone(checks, day)) return false;
  }
  return true;
}

export function trophyState(
  month: { month: string; report_written_at: string | null },
  checks: GoalCheck[],
  today: string,
): "won" | "awaiting_report" | "none" {
  // Once written the trophy is kept; "perfect and ended" is gated where the report is saved.
  if (month.report_written_at) return "won";
  const ended = monthKey(today) > monthKey(month.month);
  return ended && isPerfectMonth(checks, month.month) ? "awaiting_report" : "none";
}

export function windowPending(checks: GoalCheck[], today: string, starts?: StartDays): string[] {
  return [addDays(today, -1), addDays(today, -2)].filter((day) => dayState(checks, day, today, starts) === "pending");
}
