import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import type { StockUnit } from "@/types/database.types";

export type StockCalcInput = {
  quantity: number;
  days_per_unit: number;
  min_quantity: number;
  last_counted_on: string;
  buy_task_id: string | null;
  last_notified_on: string | null;
  unit?: StockUnit;
};
export type StockStatus = "ok" | "acabando" | "acabou";

const fmt = (d: Date) => format(d, "yyyy-MM-dd");
// Strip float noise (3 - 7/7 must be exactly 2) before ceil/compare.
const round3 = (n: number) => Math.round(n * 1000) / 1000;
// Opened unit at or below this fraction is "quase no fim".
const QUASE_MAX = 0.35;
const daysBetween = (from: string, to: string) => differenceInCalendarDays(parseISO(to), parseISO(from));

/** Continuous use: kg and partly used units drain smoothly. Whole-unit items hit each status on the same day as before. */
export function remainingUnits(item: StockCalcInput, today: string): number {
  const elapsed = Math.max(0, daysBetween(item.last_counted_on, today));
  return Math.max(0, item.quantity - elapsed / item.days_per_unit);
}

export function predictedEmptyDate(item: StockCalcInput): string {
  return fmt(addDays(parseISO(item.last_counted_on), Math.ceil(round3(item.quantity * item.days_per_unit))));
}

export function daysUntilEmpty(item: StockCalcInput, today: string): number {
  return Math.max(0, daysBetween(today, predictedEmptyDate(item)));
}

export function stockStatus(item: StockCalcInput, today: string): StockStatus {
  const r = round3(remainingUnits(item, today));
  if (r === 0) return "acabou";
  // The last unit "quase no fim" always warns, even with a 0 threshold: that is what the level chip says.
  const lastAlmostGone = (item.unit ?? "un") === "un" && r <= QUASE_MAX;
  return r <= item.min_quantity || lastAlmostGone ? "acabando" : "ok";
}

export function needsBuyTask(item: StockCalcInput, today: string): boolean {
  return item.buy_task_id === null && stockStatus(item, today) !== "ok";
}

export function needsNotification(item: StockCalcInput, today: string): boolean {
  return stockStatus(item, today) !== "ok" && item.last_notified_on !== today;
}

export function buyTaskDueDate(item: StockCalcInput, today: string): string {
  const p = predictedEmptyDate(item);
  return p > today ? p : today; // yyyy-MM-dd compares lexically
}

export function observedDaysPerUnit(prevQuantity: number, realQuantity: number, lastCountedOn: string, today: string): number | null {
  const used = prevQuantity - realQuantity;
  const days = daysBetween(lastCountedOn, today);
  return used > 0 && days > 0 ? days / used : null;
}

export function learnedDaysPerUnit(observations: number[]): number {
  const last = observations.slice(-3);
  return Math.max(1, Math.round(last.reduce((a, b) => a + b, 0) / last.length));
}

export function todayInSaoPaulo(now: Date = new Date()): string {
  return new Date(now.getTime() - 3 * 3600_000).toISOString().slice(0, 10); // Brazil has no DST
}

export function localToday(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function pushBody(names: string[]): string {
  return names.length <= 3 ? names.join(", ") : `${names.slice(0, 3).join(", ")} +${names.length - 3}`;
}

/** "1,5" or "1.5" -> 1.5; blank or junk -> NaN. */
export function parseQty(v: string): number {
  const t = v.trim().replace(",", ".");
  return t === "" ? NaN : Number(t);
}

/** Money as typed in Brazil: "1.200" and "1.200,50" use the dot for thousands; "45.9" stays a decimal. */
export function parsePrice(v: string): number {
  const t = v.trim().replace(/^R\$\s*/, "");
  if (t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t)) return parseQty(t.replace(/\./g, ""));
  return parseQty(t);
}

export function formatNumber(n: number): string {
  return round3(n).toLocaleString("pt-BR", { maximumFractionDigits: 2, useGrouping: false });
}

/** Units show the count including the opened one (same number as before decimals); kg and L show the decimal. */
export function formatQty(n: number, unit: StockUnit): string {
  return unit === "un" ? String(Math.ceil(round3(n))) : formatNumber(n);
}

export type OpenLevel = "cheio" | "metade" | "quase" | "acabou";
const LEVEL_FRACTION = { cheio: 1, metade: 0.5, quase: 0.15, acabou: 0 } as const;

/** Level of the unit in use: the fraction left of the last, opened unit. */
export function openLevel(remaining: number): OpenLevel {
  const r = round3(remaining);
  if (r <= 0) return "acabou";
  const f = r - (Math.ceil(r) - 1);
  return f > 0.75 ? "cheio" : f > QUASE_MAX ? "metade" : "quase";
}

/** New quantity for a level chip: closed units stay, the opened one becomes the chosen fraction ("acabou" = gone). */
export function levelQuantity(remaining: number, level: OpenLevel): number {
  const closed = Math.max(0, Math.ceil(round3(remaining)) - 1);
  return round3(closed + LEVEL_FRACTION[level]);
}

type Priced = { price: number | null; days_per_unit: number };

/** Estimated spend per 30 days: price per unit (un, kg or L) times units used. Null without a price. */
export function monthlyCost(item: Priced): number | null {
  return item.price === null ? null : (item.price * 30) / item.days_per_unit;
}

/** Sum for items with a price; missing counts the ones without, so the total is not read as complete. */
export function stockMonthlyTotal(items: Priced[]): { total: number; missing: number } {
  let total = 0;
  let missing = 0;
  for (const i of items) {
    const c = monthlyCost(i);
    if (c === null) missing++;
    else total += c;
  }
  return { total, missing };
}

/** Whole reais: it is an estimate. */
export function formatBRL(n: number): string {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0, minimumFractionDigits: 0 });
}
