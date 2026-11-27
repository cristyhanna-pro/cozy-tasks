"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { DragDropContext, Droppable, type DropResult } from "@hello-pangea/dnd";
import { Plus } from "lucide-react";
import { useKanbanColumns, useKanbanTasks, useCreateColumn, useReorderColumns, useMoveTask } from "@/hooks/use-kanban";
import { KanbanColumnComponent } from "./kanban-column";
import type { Task } from "@/types/database.types";

export function KanbanBoard() {
  const [newColumnName, setNewColumnName] = useState("");
  const [isAddingColumn, setIsAddingColumn] = useState(false);

  const { data: columns = [], isLoading: columnsLoading } = useKanbanColumns();
  const { data: tasks = [], isLoading: tasksLoading } = useKanbanTasks();
  const createColumn = useCreateColumn();
  const reorderColumns = useReorderColumns();
  const moveTask = useMoveTask();

  function getTasksForColumn(columnId: string): Task[] {
    return tasks
      .filter((t) => t.kanban_column_id === columnId)
      .sort((a, b) => a.order_index - b.order_index);
  }

  function onDragEnd(result: DropResult) {
    const { destination, source, draggableId, type } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    if (type === "COLUMN") {
      const reordered = [...columns];
      const [moved] = reordered.splice(source.index, 1);
      reordered.splice(destination.index, 0, moved);
      reorderColumns.mutate(reordered.map((c, i) => ({ id: c.id, order_index: i })));
      return;
    }

    // Moving a task
    const destColumnTasks = getTasksForColumn(destination.droppableId);
    const newIndex = destination.index;
    moveTask.mutate({ taskId: draggableId, columnId: destination.droppableId, orderIndex: newIndex });
    // Reorder other tasks in destination column to prevent collisions
    destColumnTasks
      .filter((t) => t.id !== draggableId)
      .forEach((t, i) => {
        const targetIndex = i >= newIndex ? i + 1 : i;
        if (t.order_index !== targetIndex) {
          moveTask.mutate({ taskId: t.id, columnId: destination.droppableId, orderIndex: targetIndex });
        }
      });
  }

  async function handleAddColumn() {
    const name = newColumnName.trim();
    if (!name) return;
    await createColumn.mutateAsync({ name });
    setNewColumnName("");
    setIsAddingColumn(false);
  }

  if (columnsLoading || tasksLoading) {
    return (
      <div className="flex gap-4 p-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="w-72 h-64 rounded-2xl bg-parchment-200 animate-pulse shrink-0" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Board header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="hidden md:flex items-center justify-between px-6 pt-6 pb-4"
      >
        <h1 className="font-philosophical text-3xl text-primary-700 font-light">Kanban</h1>
      </motion.div>

      {/* Scrollable board */}
      <div className="flex-1 overflow-x-auto pb-6">
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="all-columns" direction="horizontal" type="COLUMN">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="flex gap-4 px-6 min-h-full items-start"
                style={{ width: "max-content" }}
              >
                {columns.map((column, index) => (
                  <KanbanColumnComponent
                    key={column.id}
                    column={column}
                    tasks={getTasksForColumn(column.id)}
                    index={index}
                  />
                ))}
                {provided.placeholder}

                {/* Add column */}
                <div className="w-72 shrink-0">
                  {isAddingColumn ? (
                    <div className="bg-white rounded-2xl border border-parchment-200 p-4 space-y-3">
                      <input
                        autoFocus
                        value={newColumnName}
                        onChange={(e) => setNewColumnName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddColumn();
                          if (e.key === "Escape") { setIsAddingColumn(false); setNewColumnName(""); }
                        }}
                        placeholder="Nome da coluna..."
                        className="w-full px-3 py-2 rounded-xl bg-parchment-100 font-body text-sm text-warm-900 outline-none border border-transparent focus:border-primary-700/30 transition-colors"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={handleAddColumn}
                          disabled={!newColumnName.trim() || createColumn.isPending}
                          className="flex-1 py-2 bg-primary-700 text-white font-ui text-sm font-medium rounded-xl hover:bg-primary-700/90 disabled:opacity-50 transition-colors"
                        >
                          Criar
                        </button>
                        <button
                          onClick={() => { setIsAddingColumn(false); setNewColumnName(""); }}
                          className="flex-1 py-2 bg-parchment-100 text-warm-900/60 font-ui text-sm font-medium rounded-xl hover:bg-parchment-200 transition-colors"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setIsAddingColumn(true)}
                      className="w-full flex items-center gap-2 px-4 py-3 rounded-2xl border-2 border-dashed border-parchment-200 text-warm-900/30 hover:border-primary-700/30 hover:text-primary-700/50 font-ui text-sm transition-colors"
                    >
                      <Plus size={16} />
                      Adicionar coluna
                    </button>
                  )}
                </div>
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>

      {/* Empty state */}
      {columns.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center py-16 space-y-4 px-6">
          <div className="animate-neural-pulse w-16 h-16 rounded-full bg-primary-700/10 flex items-center justify-center">
            <span className="font-philosophical text-3xl text-primary-700/40">◫</span>
          </div>
          <blockquote className="quote-block text-center max-w-xs">
            <p className="font-philosophical text-base text-primary-700/70 italic">
              &ldquo;A organização é a arte de fazer o complexo parecer simples.&rdquo;
            </p>
          </blockquote>
          <button
            onClick={() => setIsAddingColumn(true)}
            className="inline-flex items-center gap-2 px-5 py-3 bg-primary-700 text-white font-ui text-sm font-medium rounded-xl hover:bg-primary-700/90 transition-colors"
          >
            <Plus size={16} />
            Criar primeira coluna
          </button>
        </div>
      )}
    </div>
  );
}
