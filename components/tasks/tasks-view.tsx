"use client";

import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useTasks, useUpdateTask, useDeleteTask } from "@/hooks/use-tasks";
import { TaskForm } from "@/components/tasks/task-form";
import { TaskDrawer } from "@/components/tasks/task-drawer";
import type { Task } from "@/types/database.types";

type Tab      = "todo" | "done";
type PrioFilter = "all" | "urgent" | "high" | "medium" | "low";

const PRIO_DOT: Record<string, string> = {
  urgent: "#9B3A3A",
  high:   "#687886",
  medium: "#B45309",
  low:    "rgba(30,35,40,0.3)",
};

const PRIO_LABEL: Record<string, string> = {
  urgent: "Urgente",
  high:   "Alta",
  medium: "Média",
  low:    "Baixa",
};

export function TasksView() {
  const { data: tasks = [], isLoading } = useTasks();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [tab,         setTab]         = useState<Tab>("todo");
  const [prioFilter,  setPrioFilter]  = useState<PrioFilter>("all");
  const [isFormOpen,  setIsFormOpen]  = useState(false);
  const [drawerTask,  setDrawerTask]  = useState<Task | null>(null);

  // Tinta Viva state
  const [completingIds, setCompletingIds] = useState<Set<string>>(new Set());

  const handleToggle = useCallback((task: Task) => {
    if (task.status === "done") {
      updateTask.mutate({ id: task.id, data: { status: "todo" } });
      return;
    }
    setCompletingIds(s => new Set([...s, task.id]));
    setTimeout(() => {
      updateTask.mutate({ id: task.id, data: { status: "done" } });
    }, 420);
    setTimeout(() => {
      setCompletingIds(s => { const n = new Set(s); n.delete(task.id); return n; });
    }, 650);
  }, [updateTask]);

  const todoTasks = tasks
    .filter(t => t.status !== "done" && t.status !== "cancelled")
    .filter(t => prioFilter === "all" || t.priority === prioFilter)
    .sort((a, b) => {
      const o: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
      return (o[a.priority] ?? 2) - (o[b.priority] ?? 2);
    });

  const doneTasks = tasks
    .filter(t => t.status === "done")
    .filter(t => prioFilter === "all" || t.priority === prioFilter);

  const displayTasks = tab === "todo" ? todoTasks : doneTasks;

  return (
    <>
      <div className="flex flex-col min-h-screen" style={{ background: "transparent" }}>

        {/* ── BANNER ARDÓSIA ────────────────────────────────────────────────── */}
        <div style={{ background: "var(--bg-slate-gradient)" }}>
          <div className="max-w-2xl mx-auto px-6 pt-7 pb-0 animate-fade-up">

            {/* FIG. 02 */}
            <p style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              color: "rgba(242, 236, 225, 0.35)",
              marginBottom: "8px",
            }}>
              FIG. 02 — ARQUIVO DE TAREFAS
            </p>

            {/* Título + botão */}
            <div className="flex items-end justify-between gap-4 pb-5">
              <h1 style={{
                fontFamily: "var(--font-display)",
                fontWeight: 300,
                fontSize: "clamp(2.4rem, 5vw, 3.6rem)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                lineHeight: 0.9,
                color: "#F2ECE1",
              }}>
                Tarefas
              </h1>

              <button
                onClick={() => setIsFormOpen(true)}
                className="hidden md:flex items-center gap-2 transition-opacity hover:opacity-80"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "10px",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "#F2ECE1",
                  background: "rgba(242, 236, 225, 0.12)",
                  border: "1px solid rgba(242, 236, 225, 0.22)",
                  padding: "8px 16px",
                }}
              >
                <Plus size={12} />
                Nova Tarefa
              </button>
            </div>

            {/* Sub-abas */}
            <div className="flex" style={{ borderTop: "1px solid rgba(242, 236, 225, 0.14)" }}>
              {([["todo", "A Fazer", todoTasks.length], ["done", "Feito", doneTasks.length]] as const).map(([t, label, count]) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="flex items-center gap-2 px-5 py-3 transition-opacity"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "10px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: tab === t ? "#F2ECE1" : "rgba(242, 236, 225, 0.4)",
                    background: "none",
                    border: "none",
                    borderBottom: tab === t ? "2px solid #F2ECE1" : "2px solid transparent",
                    cursor: "pointer",
                  }}
                >
                  {label}
                  <span style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "9px",
                    color: tab === t ? "rgba(242,236,225,0.7)" : "rgba(242,236,225,0.25)",
                    minWidth: "16px",
                    textAlign: "center",
                  }}>
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── CONTEÚDO ─────────────────────────────────────────────────────── */}
        <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-5 animate-appear delay-1">

          {/* Filtros de prioridade */}
          <div className="flex items-center gap-3 mb-5" style={{ borderBottom: "1px solid var(--hairline-paper)", paddingBottom: "12px" }}>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "var(--ink-3)",
              marginRight: "4px",
            }}>
              Filtro
            </span>
            {(["all", "urgent", "high", "medium", "low"] as PrioFilter[]).map(p => (
              <button
                key={p}
                onClick={() => setPrioFilter(p)}
                className="flex items-center gap-1.5 transition-opacity hover:opacity-70"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: prioFilter === p ? "var(--ink)" : "var(--ink-3)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  borderBottom: prioFilter === p ? "1px solid var(--ink)" : "1px solid transparent",
                  paddingBottom: "1px",
                }}
              >
                {p !== "all" && (
                  <span style={{
                    width: "5px",
                    height: "5px",
                    background: PRIO_DOT[p],
                    display: "inline-block",
                    flexShrink: 0,
                  }} />
                )}
                {p === "all" ? "Todos" : PRIO_LABEL[p]}
              </button>
            ))}
          </div>

          {/* Loading skeleton */}
          {isLoading && (
            <div className="space-y-2">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-10 animate-shimmer" style={{ border: "1px solid var(--hairline-paper)" }} />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!isLoading && displayTasks.length === 0 && (
            <div className="py-16 flex flex-col items-center gap-4">
              <p style={{
                fontFamily: "var(--font-script)",
                fontSize: "1.2rem",
                color: "var(--ink-3)",
              }}>
                {tab === "todo" ? "Nada pendente. Aproveite." : "Nenhuma tarefa concluída ainda."}
              </p>
              {tab === "todo" && (
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="flex items-center gap-2 transition-opacity hover:opacity-70"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "10px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "var(--ink-3)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <Plus size={12} />
                  Criar tarefa
                </button>
              )}
            </div>
          )}

          {/* Task list */}
          <AnimatePresence mode="popLayout">
            {!isLoading && displayTasks.map(task => {
              const isCompleting = completingIds.has(task.id);
              const isDone       = task.status === "done";

              return (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.22 }}
                >
                  <div
                    className="group flex items-center gap-3 py-3"
                    style={{ borderBottom: "1px solid var(--hairline-paper)" }}
                  >
                    {/* Checkbox quadrado */}
                    <button
                      onClick={() => handleToggle(task)}
                      className="shrink-0 flex items-center justify-center transition-all"
                      style={{
                        width: "14px",
                        height: "14px",
                        border: `1px solid ${isDone || isCompleting ? "var(--accent)" : "var(--ink)"}`,
                        background: isDone || isCompleting ? "var(--accent)" : "transparent",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                      aria-label={isDone ? "Desmarcar" : "Concluir"}
                    >
                      {(isDone || isCompleting) && (
                        <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                          <path d="M1 3L3 5L7 1" stroke="#F2ECE1" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>

                    {/* Ponto de prioridade */}
                    <span style={{
                      width: "5px",
                      height: "5px",
                      background: PRIO_DOT[task.priority],
                      display: "inline-block",
                      flexShrink: 0,
                    }} />

                    {/* Título — clica para abrir drawer */}
                    <button
                      onClick={() => setDrawerTask(task)}
                      className="flex-1 text-left relative overflow-hidden"
                      style={{
                        fontFamily: "var(--font-body)",
                        fontSize: "14px",
                        color: isDone ? "var(--ink-3)" : "var(--ink)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 0,
                        lineHeight: 1.4,
                      }}
                    >
                      {task.title}
                      {isCompleting && (
                        <span style={{
                          position: "absolute",
                          top: "50%",
                          left: 0,
                          height: "1px",
                          background: "var(--ink)",
                          animation: "strike 400ms cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards",
                        }} />
                      )}
                      {isDone && (
                        <span style={{
                          position: "absolute",
                          top: "50%",
                          left: 0,
                          right: 0,
                          height: "1px",
                          background: "var(--ink-3)",
                        }} />
                      )}
                    </button>

                    {/* Data */}
                    {task.due_date && (
                      <span
                        className="shrink-0"
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "10px",
                          letterSpacing: "0.08em",
                          color: "var(--ink-3)",
                        }}
                      >
                        {format(parseISO(task.due_date), "dd MMM", { locale: ptBR })}
                      </span>
                    )}

                    {/* Deletar (hover) */}
                    <button
                      onClick={() => deleteTask.mutate(task.id)}
                      className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Excluir"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: "2px",
                        color: "var(--ink-3)",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile FAB */}
      <button
        onClick={() => setIsFormOpen(true)}
        aria-label="Nova tarefa"
        className="md:hidden fixed bottom-20 right-4 w-14 h-14 text-white flex items-center justify-center z-40 transition-all hover:opacity-90"
        style={{
          background: "var(--bg-slate-gradient)",
          border: "none",
        }}
      >
        <Plus size={24} />
      </button>

      {isFormOpen && <TaskForm task={null} onClose={() => setIsFormOpen(false)} />}

      <AnimatePresence>
        {drawerTask && (
          <TaskDrawer task={drawerTask} onClose={() => setDrawerTask(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
