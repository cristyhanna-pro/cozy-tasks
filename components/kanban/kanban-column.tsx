"use client";

import { useState } from "react";
import { Draggable, Droppable } from "@hello-pangea/dnd";
import { clsx } from "clsx";
import { MoreHorizontal, Pencil, Trash2, Check, X } from "lucide-react";
import type { KanbanColumn, Task } from "@/types/database.types";
import { KanbanCard } from "./kanban-card";
import { useUpdateColumn, useDeleteColumn } from "@/hooks/use-kanban";

interface KanbanColumnProps {
  column: KanbanColumn;
  tasks: Task[];
  index: number;
}

export function KanbanColumnComponent({ column, tasks, index }: KanbanColumnProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [nameValue, setNameValue] = useState(column.name);
  const updateColumn = useUpdateColumn();
  const deleteColumn = useDeleteColumn();

  async function handleRename() {
    if (nameValue.trim() && nameValue !== column.name) {
      await updateColumn.mutateAsync({ id: column.id, data: { name: nameValue.trim() } });
    }
    setIsRenaming(false);
    setIsMenuOpen(false);
  }

  function handleDelete() {
    if (confirm(`Excluir coluna "${column.name}"? As tarefas ficarão sem coluna.`)) {
      deleteColumn.mutate(column.id);
    }
    setIsMenuOpen(false);
  }

  return (
    <Draggable draggableId={column.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={clsx(
            "flex flex-col w-72 shrink-0 bg-white rounded-2xl border border-parchment-200 overflow-hidden transition-shadow",
            snapshot.isDragging && "shadow-xl"
          )}
        >
          {/* Column header */}
          <div
            {...provided.dragHandleProps}
            className="flex items-center gap-2 px-4 py-3 border-b border-parchment-100 cursor-grab active:cursor-grabbing"
          >
            {/* Color dot */}
            <div
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: column.color }}
            />

            {/* Title / rename input */}
            {isRenaming ? (
              <div className="flex-1 flex items-center gap-1">
                <input
                  autoFocus
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRename();
                    if (e.key === "Escape") { setIsRenaming(false); setNameValue(column.name); }
                  }}
                  className="flex-1 font-ui text-sm font-medium text-warm-900 bg-parchment-100 rounded-lg px-2 py-1 outline-none"
                />
                <button onClick={handleRename} className="p-1 text-success hover:bg-success/10 rounded-lg">
                  <Check size={12} />
                </button>
                <button onClick={() => { setIsRenaming(false); setNameValue(column.name); }} className="p-1 text-warm-900/40 hover:bg-parchment-100 rounded-lg">
                  <X size={12} />
                </button>
              </div>
            ) : (
              <span className="flex-1 font-ui text-sm font-medium text-warm-900 truncate">
                {column.name}
              </span>
            )}

            {/* Task count */}
            <span className="font-ui text-xs text-warm-900/30 shrink-0">{tasks.length}</span>

            {/* Menu */}
            <div className="relative shrink-0">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-1 rounded-lg text-warm-900/30 hover:text-warm-900/60 hover:bg-parchment-100 transition-colors"
                aria-label="Opções da coluna"
              >
                <MoreHorizontal size={14} />
              </button>

              {isMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-xl border border-parchment-200 shadow-lg z-20 py-1 overflow-hidden">
                    <button
                      onClick={() => { setIsRenaming(true); setIsMenuOpen(false); }}
                      className="w-full flex items-center gap-2 px-3 py-2 font-ui text-sm text-warm-900/70 hover:bg-parchment-100 transition-colors"
                    >
                      <Pencil size={13} />
                      Renomear
                    </button>
                    <button
                      onClick={handleDelete}
                      className="w-full flex items-center gap-2 px-3 py-2 font-ui text-sm text-danger hover:bg-danger/5 transition-colors"
                    >
                      <Trash2 size={13} />
                      Excluir
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Droppable task list */}
          <Droppable droppableId={column.id} type="TASK">
            {(dropProvided, dropSnapshot) => (
              <div
                ref={dropProvided.innerRef}
                {...dropProvided.droppableProps}
                className={clsx(
                  "flex-1 flex flex-col gap-2 p-3 min-h-24 transition-colors",
                  dropSnapshot.isDraggingOver && "bg-primary-700/5"
                )}
              >
                {tasks.map((task, taskIndex) => (
                  <KanbanCard key={task.id} task={task} index={taskIndex} />
                ))}
                {dropProvided.placeholder}

                {tasks.length === 0 && !dropSnapshot.isDraggingOver && (
                  <div className="flex-1 flex items-center justify-center py-6">
                    <p className="font-body text-xs text-warm-900/25 text-center">
                      Arraste tarefas aqui
                    </p>
                  </div>
                )}
              </div>
            )}
          </Droppable>
        </div>
      )}
    </Draggable>
  );
}
