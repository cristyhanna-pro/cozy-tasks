import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";

export type StockCalcInput = {
  quantity: number;
  days_per_unit: number;
  min_quantity: number;
  last_counted_on: string;
  buy_task_id: string | null;
  last_notified_on: string | null;
};
export type StockStatus = "ok" | "acabando" | "acabou";

const fmt = (d: Date) => format(d, "yyyy-MM-dd");
const daysBetween = (from: string, to: string) => differenceInCalendarDays(parseISO(to), parseISO(from));

export function remainingUnits(item: StockCalcInput, today: string): number {
  const elapsed = Math.max(0, daysBetween(item.last_counted_on, today));
  return Math.max(0, item.quantity - Math.floor(elapsed / item.days_per_unit));
}

export function predictedEmptyDate(item: StockCalcInput): string {
  return fmt(addDays(parseISO(item.last_counted_on), item.quantity * item.days_per_unit));
}

export function daysUntilEmpty(item: StockCalcInput, today: string): number {
  return Math.max(0, daysBetween(today, predictedEmptyDate(item)));
}

/** Share of the last count still left, 0..1, draining day by day (drives the level bar). */
export function stockFill(item: StockCalcInput, today: string): number {
  const total = item.quantity * item.days_per_unit;
  return total > 0 ? Math.min(1, daysUntilEmpty(item, today) / total) : 0;
}

export function stockStatus(item: StockCalcInput, today: string): StockStatus {
  const r = remainingUnits(item, today);
  if (r === 0) return "acabou";
  return r <= item.min_quantity ? "acabando" : "ok";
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
