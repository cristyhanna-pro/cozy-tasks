"use client";

import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Task } from "@/types/database.types";

function shortDate(due: string | null, today: string): string {
  if (!due) return "sem data";
  const day = parseISO(due.slice(0, 10));
  // Within the coming week the weekday is clearer ("sex"); later, the date ("28 dez").
  return differenceInCalendarDays(day, parseISO(today)) < 7
    ? format(day, "EEE", { locale: ptBR })
    : format(day, "d MMM", { locale: ptBR });
}

export function LaterList({ tasks, today, onToggle }: { tasks: Task[]; today: string; onToggle: (task: Task) => void }) {
  if (tasks.length === 0) return null;
  return (
    <section aria-label="Depois">
      <h2 style={{
        fontFamily: "var(--font-display)",
        fontWeight: 800,
        fontSize: "1.1rem",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
        color: "var(--blue-deep)",
      }}>
        Depois
      </h2>
      <ul className="mt-1">
        {tasks.map((task, i) => (
          <li
            key={task.id}
            className="font-ui flex min-h-11 items-center gap-3 text-sm"
            style={{ borderTop: i ? "1px solid var(--divider)" : undefined }}
          >
            <button
              type="button"
              aria-label={`Concluir ${task.title}`}
              onClick={() => onToggle(task)}
              className="flex h-11 w-11 shrink-0 items-center justify-center -ml-3"
            >
              <span aria-hidden className="block h-[18px] w-[18px] rounded-full" style={{ border: "2px solid var(--blue)" }} />
            </button>
            <span className="min-w-0 flex-1 break-words" style={{ color: "var(--ink)" }}>{task.title}</span>
            <span className="shrink-0 text-xs" style={{ color: "var(--ink-3)" }}>{shortDate(task.due_date, today)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
