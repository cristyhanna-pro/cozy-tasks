import { addDays, addMonths, format } from "date-fns";
import type { Task } from "@/types/database.types";

/** First occurrence after both the current due date and today. Dates are YYYY-MM-DD. */
export function nextDueDate(
  due: string | null,
  recurrence: NonNullable<Task["recurrence"]>,
  interval: number | null,
  today: string,
): string {
  const [y, m, d] = (due ?? today).split("-").map(Number);
  // Local noon keeps the calendar day stable in any timezone, DST included.
  const base = new Date(y, m - 1, d, 12);
  const days = recurrence === "daily" ? 1 : recurrence === "weekly" ? 7 : Math.max(1, interval ?? 1);
  let next: string;
  let n = 1;
  do {
    // Always step from the base, so a month-end clamp does not carry into later months.
    const date = recurrence === "monthly" ? addMonths(base, n) : addDays(base, days * n);
    next = format(date, "yyyy-MM-dd");
    n++;
  } while (next <= today);
  return next;
}
