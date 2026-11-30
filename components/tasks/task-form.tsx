"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { clsx } from "clsx";
import { taskSchema, type TaskFormValues, PRIORITY_LABELS, STATUS_LABELS } from "@/lib/validations/task";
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
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-warm-900/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Sheet / Dialog */}
      <div
        className="w-full md:max-w-lg bg-white rounded-t-2xl md:rounded-2xl shadow-xl animate-fade-up flex flex-col overflow-hidden"
        style={{ maxHeight: "92dvh" }}
      >
        {/* Header — fixo no topo */}
        <div className="shrink-0 flex items-center justify-between px-6 pt-5 pb-4 border-b border-parchment-200">
          <h2 className="font-philosophical text-xl text-primary-700 font-light">
            {isEdit ? "Editar Tarefa" : "Nova Tarefa"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl text-warm-900/40 hover:text-warm-900 hover:bg-parchment-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form — é o próprio scroll container; botão usa sticky */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto min-h-0"
        >
          {/* Campos */}
          <div className="px-6 py-5 space-y-4">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="font-ui text-xs font-medium text-warm-900/60 uppercase tracking-wider">
                Título *
              </label>
              <input
                {...register("title")}
                placeholder="O que precisa ser feito?"
                className={clsx(
                  "w-full px-4 py-3 rounded-xl bg-parchment-100 font-body text-sm text-warm-900 placeholder:text-warm-900/30 outline-none border transition-colors",
                  errors.title
                    ? "border-danger/50 focus:border-danger"
                    : "border-transparent focus:border-primary-700/30"
                )}
              />
              {errors.title && (
                <p className="font-body text-xs text-danger">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="font-ui text-xs font-medium text-warm-900/60 uppercase tracking-wider">
                Descrição
              </label>
              <textarea
                {...register("description")}
                placeholder="Detalhes opcionais..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-parchment-100 font-body text-sm text-warm-900 placeholder:text-warm-900/30 outline-none border border-transparent focus:border-primary-700/30 transition-colors resize-none"
              />
            </div>

            {/* Priority + Status row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-ui text-xs font-medium text-warm-900/60 uppercase tracking-wider">
                  Prioridade
                </label>
                <select
                  {...register("priority")}
                  className="w-full px-4 py-3 rounded-xl bg-parchment-100 font-body text-sm text-warm-900 outline-none border border-transparent focus:border-primary-700/30 transition-colors"
                >
                  {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-ui text-xs font-medium text-warm-900/60 uppercase tracking-wider">
                  Status
                </label>
                <select
                  {...register("status")}
                  className="w-full px-4 py-3 rounded-xl bg-parchment-100 font-body text-sm text-warm-900 outline-none border border-transparent focus:border-primary-700/30 transition-colors"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Due date */}
            <div className="space-y-1.5">
              <label className="font-ui text-xs font-medium text-warm-900/60 uppercase tracking-wider">
                Data limite
              </label>
              <input
                type="date"
                {...register("due_date")}
                className="w-full px-4 py-3 rounded-xl bg-parchment-100 font-body text-sm text-warm-900 outline-none border border-transparent focus:border-primary-700/30 transition-colors"
              />
            </div>
          </div>

          {/* Botão sticky — sempre visível no fundo da área de scroll */}
          <div
            className="sticky bottom-0 flex gap-3 px-6 py-4 border-t border-parchment-200"
            style={{ background: "white", paddingBottom: "max(env(safe-area-inset-bottom), 16px)" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-xl font-ui text-sm font-medium text-warm-900/60 bg-parchment-100 hover:bg-parchment-200 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-3 rounded-xl font-ui text-sm font-medium text-white bg-primary-700 hover:bg-primary-700/90 disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? "Salvando..." : isEdit ? "Salvar" : "Criar Tarefa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
