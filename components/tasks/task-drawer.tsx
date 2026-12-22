"use client";

import { useState, useEffect, useRef } from "react";
import { X, Trash2, Plus, Check, RefreshCw, FolderOpen, ChevronDown } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";
import type { Task } from "@/types/database.types";
import { useUpdateTask, useDeleteTask } from "@/hooks/use-tasks";
import { useSubtasks, useCreateSubtask, useUpdateSubtask, useDeleteSubtask } from "@/hooks/use-subtasks";
import { useProjects } from "@/hooks/use-projects";
import { PRIORITY_LABELS, STATUS_LABELS, CATEGORY_LABELS } from "@/lib/validations/task";
import { clsx } from "clsx";

interface TaskDrawerProps {
  task: Task;
  onClose: () => void;
}

const PRIORITY_COLOR: Record<string, string> = {
  urgent: "#9B3A3A",
  high: "#6E7D8B",
  medium: "#B8860B",
  low: "#D8D1C5",
};

const RECURRENCE_LABELS: Record<string, string> = {
  daily: "Diária",
  weekdays: "Dias úteis (seg a sex)",
  weekly: "Semanal",
  monthly: "Mensal",
  custom: "Personalizada",
};

export function TaskDrawer({ task, onClose }: TaskDrawerProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [newSubtask, setNewSubtask] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const { data: subtasks = [] } = useSubtasks(task.id);
  const createSubtask = useCreateSubtask(task.id);
  const updateSubtask = useUpdateSubtask(task.id);
  const deleteSubtaskMut = useDeleteSubtask(task.id);
  const { data: projects = [] } = useProjects();

  useEffect(() => {
    setTitle(task.title);
    setDescription(task.description ?? "");
  }, [task.id]);

  function saveTitle() {
    const trimmed = title.trim();
    if (trimmed && trimmed !== task.title) {
      updateTask.mutate({ id: task.id, data: { title: trimmed } });
    } else {
      setTitle(task.title);
    }
  }

  function saveDescription() {
    const trimmed = description.trim() || undefined;
    if (trimmed !== (task.description ?? undefined)) {
      updateTask.mutate({ id: task.id, data: { description: trimmed } });
    }
  }

  function handleAddSubtask() {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    createSubtask.mutate(trimmed);
    setNewSubtask("");
  }

  function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    deleteTask.mutate(task.id);
    onClose();
  }

  const projectName = projects.find(p => p.id === task.project_id)?.title;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20"
        onClick={onClose}
      />

      {/* Drawer */}
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed right-0 top-0 bottom-0 z-50 flex flex-col"
        style={{
          width: "min(480px, 100vw)",
          background: "#FAF7F2",
          borderLeft: "1px solid #D8D1C5",
          boxShadow: "-8px 0 32px rgba(38,43,48,0.08)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 shrink-0"
          style={{ borderBottom: "1px solid #D8D1C5", background: "#F4EFE6" }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: PRIORITY_COLOR[task.priority] }}
            />
            <span
              style={{
                fontFamily: "var(--font-ui)",
                fontSize: "9px",
                letterSpacing: "0.28em",
                textTransform: "uppercase",
                color: "rgba(102,109,115,0.6)",
              }}
            >
              Detalhe da tarefa
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 transition-opacity hover:opacity-60"
            style={{ color: "#666D73" }}
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

          {/* Title */}
          <input
            ref={titleRef}
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={e => e.key === "Enter" && titleRef.current?.blur()}
            className="w-full outline-none bg-transparent"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.5rem",
              letterSpacing: "0.04em",
              color: "#262B30",
              lineHeight: 1.2,
            }}
          />

          {/* Description */}
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            onBlur={saveDescription}
            placeholder="Adicione uma descrição..."
            rows={3}
            className="w-full outline-none resize-none bg-transparent"
            style={{
              fontFamily: "var(--font-ui)",
              fontSize: "13px",
              color: "#666D73",
              lineHeight: 1.6,
            }}
          />

          <div style={{ height: "1px", background: "#D8D1C5" }} />

          {/* Meta fields grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Priority */}
            <MetaSelect
              label="Prioridade"
              value={task.priority}
              options={Object.entries(PRIORITY_LABELS).map(([v, l]) => ({ value: v, label: l }))}
              onChange={v => updateTask.mutate({ id: task.id, data: { priority: v as Task["priority"] } })}
            />
            {/* Status */}
            <MetaSelect
              label="Status"
              value={task.status}
              options={Object.entries(STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }))}
              onChange={v => updateTask.mutate({ id: task.id, data: { status: v as Task["status"] } })}
            />
          </div>

          {/* Categoria — full width, select nativo garantido */}
          <div className="space-y-1.5">
            <FieldLabel>Categoria</FieldLabel>
            <select
              value={task.category ?? "outros"}
              onChange={e => updateTask.mutate({ id: task.id, data: { category: e.target.value as Task["category"] } })}
              style={{
                width: "100%",
                fontFamily: "var(--font-ui)",
                fontSize: "13px",
                color: "#262B30",
                background: "#F4EFE6",
                border: "1px solid #D8D1C5",
                borderRadius: "2px",
                padding: "8px 12px",
                cursor: "pointer",
              }}
            >
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {/* Due date */}
          <div className="space-y-1.5">
            <FieldLabel>Data limite</FieldLabel>
            <input
              type="date"
              defaultValue={task.due_date?.slice(0, 10) ?? ""}
              onBlur={e => updateTask.mutate({ id: task.id, data: { due_date: e.target.value || undefined } })}
              className="w-full outline-none"
              style={{
                fontFamily: "var(--font-ui)",
                fontSize: "13px",
                color: "#262B30",
                background: "#F4EFE6",
                border: "1px solid #D8D1C5",
                borderRadius: "2px",
                padding: "8px 12px",
              }}
            />
          </div>

          {/* Project */}
          <div className="space-y-1.5">
            <FieldLabel>Projeto</FieldLabel>
            <div className="relative">
              <select
                value={task.project_id ?? ""}
                onChange={e => updateTask.mutate({ id: task.id, data: { project_id: e.target.value || null } })}
                className="w-full appearance-none outline-none pr-8"
                style={{
                  fontFamily: "var(--font-ui)",
                  fontSize: "13px",
                  color: task.project_id ? "#262B30" : "#999",
                  background: "#F4EFE6",
                  border: "1px solid #D8D1C5",
                  borderRadius: "2px",
                  padding: "8px 12px",
                }}
              >
                <option value="">Nenhum projeto</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "#999" }} />
            </div>
          </div>

          {/* Recurrence */}
          <div className="space-y-1.5">
            <FieldLabel><RefreshCw size={9} className="inline mr-1" />Recorrência</FieldLabel>
            <select
              value={task.recurrence ?? ""}
              onChange={e => updateTask.mutate({ id: task.id, data: { recurrence: (e.target.value || null) as Task["recurrence"] } })}
              style={{
                width: "100%",
                fontFamily: "var(--font-ui)",
                fontSize: "13px",
                color: task.recurrence ? "#262B30" : "#999",
                background: "#F4EFE6",
                border: "1px solid #D8D1C5",
                borderRadius: "2px",
                padding: "8px 12px",
                cursor: "pointer",
              }}
            >
              <option value="">Sem recorrência</option>
              {Object.entries(RECURRENCE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          <div style={{ height: "1px", background: "#D8D1C5" }} />

          {/* Subtasks */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <FieldLabel>
                Subtarefas
                {subtasks.length > 0 && (
                  <span
                    className="ml-2 px-1.5 py-0.5"
                    style={{ fontFamily: "var(--font-ui)", fontSize: "9px", fontWeight: 700, color: "#6E7D8B", background: "rgba(110,125,139,0.12)", borderRadius: "2px" }}
                  >
                    {subtasks.filter(s => s.completed).length}/{subtasks.length}
                  </span>
                )}
              </FieldLabel>
            </div>

            {/* Progress bar */}
            {subtasks.length > 0 && (
              <div className="h-1 rounded-full overflow-hidden" style={{ background: "#D8D1C5" }}>
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.round((subtasks.filter(s => s.completed).length / subtasks.length) * 100)}%`,
                    background: "#4A7C59",
                    borderRadius: "2px",
                  }}
                />
              </div>
            )}

            {/* List */}
            <div className="space-y-1">
              <AnimatePresence>
                {subtasks.map(s => (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    className="flex items-center gap-2 group"
                  >
                    <button
                      onClick={() => updateSubtask.mutate({ id: s.id, data: { completed: !s.completed } })}
                      className="shrink-0 w-4 h-4 flex items-center justify-center transition-colors"
                      style={{
                        border: `1.5px solid ${s.completed ? "#4A7C59" : "#D8D1C5"}`,
                        borderRadius: "2px",
                        background: s.completed ? "#4A7C59" : "transparent",
                      }}
                      aria-label={s.completed ? "Desmarcar" : "Concluir"}
                    >
                      {s.completed && <Check size={9} color="white" strokeWidth={3} />}
                    </button>
                    <span
                      className={clsx("flex-1 font-ui text-[13px]", s.completed && "line-through opacity-40")}
                      style={{ color: "#262B30" }}
                    >
                      {s.title}
                    </span>
                    <button
                      onClick={() => deleteSubtaskMut.mutate(s.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 transition-opacity"
                      style={{ color: "#D8D1C5" }}
                      aria-label="Remover subtarefa"
                    >
                      <X size={12} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Add subtask */}
            <div className="flex gap-2">
              <input
                value={newSubtask}
                onChange={e => setNewSubtask(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddSubtask()}
                placeholder="Nova subtarefa..."
                className="flex-1 outline-none"
                style={{
                  fontFamily: "var(--font-ui)",
                  fontSize: "13px",
                  color: "#262B30",
                  background: "#F4EFE6",
                  border: "1px solid #D8D1C5",
                  borderRadius: "2px",
                  padding: "7px 10px",
                }}
              />
              <button
                onClick={handleAddSubtask}
                disabled={!newSubtask.trim() || createSubtask.isPending}
                className="px-3 py-2 transition-opacity hover:opacity-80 disabled:opacity-30"
                style={{ background: "#6E7D8B", borderRadius: "2px", color: "#F4EFE6" }}
                aria-label="Adicionar subtarefa"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="shrink-0 px-5 py-4 flex items-center justify-between"
          style={{ borderTop: "1px solid #D8D1C5", background: "#F4EFE6" }}
        >
          <span
            style={{
              fontFamily: "var(--font-ui)",
              fontSize: "10px",
              letterSpacing: "0.1em",
              color: "rgba(102,109,115,0.5)",
            }}
          >
            {task.created_at ? `Criada em ${format(parseISO(task.created_at), "dd MMM yyyy", { locale: ptBR })}` : ""}
          </span>
          <button
            onClick={handleDelete}
            className={clsx(
              "flex items-center gap-1.5 px-3 py-2 font-ui text-xs transition-colors",
              confirmDelete
                ? "text-white"
                : "text-red-700 hover:bg-red-50"
            )}
            style={{
              borderRadius: "2px",
              background: confirmDelete ? "#9B3A3A" : "transparent",
              border: `1px solid ${confirmDelete ? "#9B3A3A" : "rgba(155,58,58,0.3)"}`,
            }}
          >
            <Trash2 size={12} />
            {confirmDelete ? "Confirmar?" : "Excluir"}
          </button>
        </div>
      </motion.div>
    </>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <p
      style={{
        fontFamily: "var(--font-ui)",
        fontSize: "9px",
        fontWeight: 700,
        letterSpacing: "0.28em",
        textTransform: "uppercase",
        color: "rgba(102,109,115,0.6)",
      }}
    >
      {children}
    </p>
  );
}

function MetaSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <FieldLabel>{label}</FieldLabel>
      <div className="relative">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full appearance-none outline-none pr-7"
          style={{
            fontFamily: "var(--font-ui)",
            fontSize: "13px",
            color: "#262B30",
            background: "#F4EFE6",
            border: "1px solid #D8D1C5",
            borderRadius: "2px",
            padding: "8px 10px",
          }}
        >
          {options.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "#999" }} />
      </div>
    </div>
  );
}
