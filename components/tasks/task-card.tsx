"use client";

import { useState } from "react";
import { Pencil, Trash2, Calendar } from "lucide-react";
import { clsx } from "clsx";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Task } from "@/types/database.types";
import { PRIORITY_LABELS, PRIORITY_COLORS, STATUS_LABELS } from "@/lib/validations/task";
import { useUpdateTask, useDeleteTask } from "@/hooks/use-tasks";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
}

export function TaskCard({ task, onEdit }: TaskCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const isDone = task.status === "done";

  function handleToggle() {
    updateTask.mutate({ id: task.id, data: { status: isDone ? "todo" : "done" } });
  }

  function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    deleteTask.mutate(task.id);
  }

  return (
    <div
      data-priority={task.priority}
      className={clsx(
        "task-card flex items-start gap-3 group p-4",
        isDone && "opacity-60"
      )}
    >
      {/* Checkbox */}
      <button
        onClick={handleToggle}
        aria-label={isDone ? "Marcar como pendente" : "Marcar como concluída"}
        className={clsx(
          "mt-0.5 w-5 h-5 rounded-full border-2 shrink-0 transition-colors",
          isDone
            ? "bg-success border-success"
            : "border-primary-700/30 hover:border-primary-700"
        )}
      >
        {isDone && (
          <svg viewBox="0 0 12 12" fill="none" className="w-full h-full p-0.5">
            <path
              d="M2 6l3 3 5-5"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p
          className={clsx(
            "font-body text-sm text-warm-900 leading-snug",
            isDone && "line-through"
          )}
        >
          {task.title}
        </p>

        {task.description && (
          <p className="font-body text-xs text-warm-900/50 mt-0.5 line-clamp-2">
            {task.description}
          </p>
        )}

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {/* Priority badge */}
          <span
            className={clsx(
              "font-ui text-[10px] px-2 py-0.5 rounded-full",
              PRIORITY_COLORS[task.priority]
            )}
          >
            {PRIORITY_LABELS[task.priority]}
          </span>

          {/* Status badge */}
          {task.status !== "todo" && task.status !== "done" && (
            <span className="font-ui text-[10px] px-2 py-0.5 rounded-full text-primary-700/70 bg-primary-700/10">
              {STATUS_LABELS[task.status]}
            </span>
          )}

          {/* Due date */}
          {task.due_date && (
            <span className="flex items-center gap-1 font-ui text-[10px] text-warm-900/40">
              <Calendar size={10} />
              {format(new Date(task.due_date), "dd MMM", { locale: ptBR })}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 md:transition-opacity shrink-0">
        <button
          onClick={() => onEdit(task)}
          aria-label="Editar tarefa"
          className="p-1.5 rounded-lg text-warm-900/30 hover:text-primary-700 hover:bg-primary-700/10 transition-colors"
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={handleDelete}
          aria-label={confirmDelete ? "Confirmar exclusão" : "Excluir tarefa"}
          className={clsx(
            "p-1.5 rounded-lg transition-colors",
            confirmDelete
              ? "text-white bg-danger"
              : "text-warm-900/30 hover:text-danger hover:bg-danger/10"
          )}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
