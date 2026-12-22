import { endOfWeek, format, parseISO } from "date-fns";
import type { Task } from "@/types/database.types";

export type TaskRange = "today" | "week" | "all";

/** "today" and "week" include overdue; the week starts on Monday; undated is only in "all". */
export function inRange(task: Pick<Task, "due_date">, range: TaskRange, today: string): boolean {
  if (range === "all") return true;
  const due = task.due_date?.slice(0, 10);
  if (!due) return false;
  const end = range === "today" ? today : format(endOfWeek(parseISO(today), { weekStartsOn: 1 }), "yyyy-MM-dd");
  return due <= end;
}
