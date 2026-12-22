import { format } from "date-fns";
import { photoHash } from "@/lib/mural/assign";
import type { Task } from "@/types/database.types";

const localDay = (iso: string) => format(new Date(iso), "yyyy-MM-dd");

/** Início: o feed (hoje, atrasadas e feitas hoje) e "Depois" (futuras ou sem data). */
export function splitHome(
  tasks: Task[],
  today: string,
  dayOf: (iso: string) => string = localDay,
): { feed: Task[]; later: Task[] } {
  const pending: Task[] = [];
  const done: Task[] = [];
  const later: Task[] = [];
  for (const t of tasks) {
    if (t.status === "cancelled") continue;
    if (t.status === "done") {
      if (dayOf(t.updated_at) === today) done.push(t);
      continue;
    }
    const due = t.due_date?.slice(0, 10);
    (due && due <= today ? pending : later).push(t);
  }
  pending.sort((a, b) => a.due_date!.localeCompare(b.due_date!));
  return { feed: [...pending, ...done], later };
}

// Keyed by task id, so a pin keeps its height when others are added or completed.
export function pinHeight(id: string, title: string): number {
  return [150, 190, 130, 170, 210][(photoHash(id, "pin") + title.length) % 5];
}
