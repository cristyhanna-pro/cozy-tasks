"use client";

import { Draggable } from "@hello-pangea/dnd";
import { clsx } from "clsx";
import { Calendar, GripVertical } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Task } from "@/types/database.types";
import { PRIORITY_COLORS, PRIORITY_LABELS } from "@/lib/validations/task";

interface KanbanCardProps {
  task: Task;
  index: number;
}

export function KanbanCard({ task, index }: KanbanCardProps) {
  const isDone = task.status === "done";

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={clsx(
            "task-card select-none",
            snapshot.isDragging && "rotate-1 shadow-lg opacity-95"
          )}
        >
          <div className="flex items-start gap-2">
            {/* Drag handle */}
            <div
              {...provided.dragHandleProps}
              className="mt-0.5 text-warm-900/20 hover:text-warm-900/40 transition-colors cursor-grab active:cursor-grabbing shrink-0"
              aria-label="Arrastar tarefa"
            >
              <GripVertical size={14} />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-2">
              <p
                className={clsx(
                  "font-body text-sm text-warm-900 leading-snug",
                  isDone && "line-through opacity-50"
                )}
              >
                {task.title}
              </p>

              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={clsx(
                    "font-ui text-[10px] px-2 py-0.5 rounded-full",
                    PRIORITY_COLORS[task.priority]
                  )}
                >
                  {PRIORITY_LABELS[task.priority]}
                </span>

                {task.due_date && (
                  <span className="flex items-center gap-1 font-ui text-[10px] text-warm-900/40">
                    <Calendar size={10} />
                    {format(new Date(task.due_date), "dd MMM", { locale: ptBR })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
