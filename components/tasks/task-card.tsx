import { Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { overdueLabel } from "@/components/dashboard/today-feed";
import { PRIORITY_DOT, RECURRENCE_LABELS } from "@/lib/validations/task";
import type { Task } from "@/types/database.types";

interface TaskCardProps {
  task: Task;
  today: string;
  completing: boolean;
  onToggle: (task: Task) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TaskCard({ task, today, completing, onToggle, onOpen, onDelete }: TaskCardProps) {
  const isDone = task.status === "done";
  const checked = isDone || completing;
  const due = task.due_date?.slice(0, 10);
  const late = due && !isDone ? overdueLabel(due, today) : null;
  const dateLine = late ? `atrasada · ${late}`
    : due === today ? "hoje"
    : due ? format(parseISO(due), "d MMM", { locale: ptBR })
    : null;

  return (
    <div
      className="card-float group mb-2 flex items-center gap-1 py-1 pl-1 pr-3"
      style={{
        boxShadow: `inset 4px 0 0 ${PRIORITY_DOT[task.priority]}, var(--shadow-float)`,
        opacity: isDone ? 0.6 : 1,
      }}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        aria-label={isDone ? `Desmarcar ${task.title}` : `Concluir ${task.title}`}
        className="flex h-11 w-11 shrink-0 items-center justify-center"
      >
        <span
          aria-hidden
          className="flex h-5 w-5 items-center justify-center rounded-full text-xs"
          style={{
            border: `2px solid ${checked ? "var(--gold)" : "var(--blue)"}`,
            background: checked ? "var(--gold)" : "transparent",
            color: "var(--blue-deep)",
          }}
        >
          {checked && "✓"}
        </span>
      </button>

      <button type="button" onClick={() => onOpen(task.id)} className="min-w-0 flex-1 py-1.5 text-left">
        <span
          className={`relative inline-block max-w-full break-words font-ui text-sm${isDone ? " line-through" : completing ? " strike-through" : ""}`}
          style={{ color: "var(--ink)" }}
        >
          {task.title}
        </span>
        {dateLine && (
          <span className="block font-ui" style={{ fontSize: "10px", color: late ? "var(--late)" : "var(--ink-3)" }}>
            {dateLine}
          </span>
        )}
      </button>

      {task.recurrence && (
        <span
          className="shrink-0 rounded-full px-2 py-0.5 font-ui"
          style={{ fontSize: "10px", background: "var(--blue-baby)", color: "var(--blue-deep)" }}
        >
          {RECURRENCE_LABELS[task.recurrence].split(" (")[0].toLowerCase()}
        </span>
      )}

      {/* Desktop only: on touch it would be an invisible one-tap delete; the drawer deletes with confirmation. */}
      <button
        type="button"
        onClick={() => onDelete(task.id)}
        aria-label={`Excluir ${task.title}`}
        className="hidden shrink-0 p-1 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 md:block"
        style={{ color: "var(--ink-3)" }}
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}
