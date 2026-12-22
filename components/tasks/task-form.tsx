"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { clsx } from "clsx";
import { taskSchema, type TaskFormValues, PRIORITY_LABELS, STATUS_LABELS, CATEGORY_LABELS } from "@/lib/validations/task";
import { useCreateTask, useUpdateTask } from "@/hooks/use-tasks";
import type { Task } from "@/types/database.types";

interface TaskFormProps {
  task?: Task | null;
  onClose: () => void;
  defaultColumnId?: string;
  defaultDueDate?: string;
}

export function TaskForm({ task, onClose, defaultColumnId, defaultDueDate }: TaskFormProps) {
  const isEdit = !!task;
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "todo",
      priority: task?.priority ?? "medium",
      due_date: task?.due_date?.slice(0, 10) ?? defaultDueDate ?? "",
      category: task?.category ?? "outros",
    },
  });

  useEffect(() => {
    if (task) {
      reset({
        title: task.title,
        description: task.description ?? "",
        status: task.status,
        priority: task.priority,
        due_date: task.due_date?.slice(0, 10) ?? "",
        category: task.category ?? "outros",
      });
    }
  }, [task, reset]);

  async function onSubmit(values: TaskFormValues) {
    const payload = { ...values, due_date: values.due_date || undefined };
    if (isEdit && task) {
      await updateTask.mutateAsync({ id: task.id, data: payload });
    } else {
      await createTask.mutateAsync({ values: payload, kanbanColumnId: defaultColumnId });
    }
    onClose();
  }

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Sheet / Dialog — altura fixa garante botão sempre visível */}
      <div
        className="w-full md:max-w-lg bg-[var(--surface)] rounded-t-2xl md:rounded-2xl shadow-[var(--shadow-lg)] animate-fade-up"
        style={{
          height: "min(580px, 92dvh)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div style={{ flexShrink: 0 }} className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-[var(--divider)]">
          <h2 className="text-xl font-extrabold text-[var(--blue-deep)]">
            {isEdit ? "Editar Tarefa" : "Nova Tarefa"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Campos com scroll */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}
        >
          <div style={{ flex: 1, overflowY: "auto" }} className="px-6 py-5 space-y-4">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="font-ui text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
                Título *
              </label>
              <input
                {...register("title")}
                placeholder="O que precisa ser feito?"
                className={clsx(
                  "w-full px-4 py-3 rounded-xl bg-[var(--bg)] font-body text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none border transition-colors",
                  errors.title
                    ? "border-[var(--late)] focus:border-[var(--late)]"
                    : "border-transparent focus:border-[var(--blue)]"
                )}
              />
              {errors.title && (
                <p className="font-body text-xs text-[var(--late)]">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="font-ui text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
                Descrição
              </label>
              <textarea
                {...register("description")}
                placeholder="Detalhes opcionais..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-[var(--bg)] font-body text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none border border-transparent focus:border-[var(--blue)] transition-colors resize-none"
              />
            </div>

            {/* Priority + Status */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-ui text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
                  Prioridade
                </label>
                <select
                  {...register("priority")}
                  className="w-full px-4 py-3 rounded-xl bg-[var(--bg)] font-body text-sm text-[var(--ink)] outline-none border border-transparent focus:border-[var(--blue)] transition-colors"
                >
                  {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-ui text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
                  Status
                </label>
                <select
                  {...register("status")}
                  className="w-full px-4 py-3 rounded-xl bg-[var(--bg)] font-body text-sm text-[var(--ink)] outline-none border border-transparent focus:border-[var(--blue)] transition-colors"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="font-ui text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
                Categoria
              </label>
              <select
                {...register("category")}
                className="w-full px-4 py-3 rounded-xl bg-[var(--bg)] font-body text-sm text-[var(--ink)] outline-none border border-transparent focus:border-[var(--blue)] transition-colors"
              >
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            {/* Due date */}
            <div className="space-y-1.5">
              <label className="font-ui text-xs font-medium text-[var(--ink-3)] uppercase tracking-wider">
                Data limite
              </label>
              <input
                type="date"
                {...register("due_date")}
                className="w-full px-4 py-3 rounded-xl bg-[var(--bg)] font-body text-sm text-[var(--ink)] outline-none border border-transparent focus:border-[var(--blue)] transition-colors"
              />
            </div>
          </div>

          {/* Botões — fora do scroll, sempre visíveis */}
          <div
            style={{
              flexShrink: 0,
              display: "flex",
              gap: "12px",
              padding: "16px 24px",
              paddingBottom: "max(env(safe-area-inset-bottom), 16px)",
              borderTop: "1px solid var(--divider)",
              background: "var(--surface)",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: "12px 16px",
                fontFamily: "var(--font-ui)",
                fontSize: "14px",
                fontWeight: 500,
                color: "var(--ink-2)",
                background: "var(--surface-2)",
                border: "none",
                cursor: "pointer",
                borderRadius: "10px",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                flex: 1,
                padding: "12px 16px",
                fontFamily: "var(--font-ui)",
                fontSize: "14px",
                fontWeight: 500,
                color: "white",
                background: "var(--blue)",
                border: "none",
                borderRadius: "10px",
                cursor: isSubmitting ? "not-allowed" : "pointer",
                opacity: isSubmitting ? 0.6 : 1,
              }}
            >
              {isSubmitting ? "Salvando..." : isEdit ? "Salvar" : "Criar Tarefa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
