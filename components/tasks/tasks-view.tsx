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
  urgent: "#C94040",
  high:   "#E07B3A",
  medium: "#E6B84E",
  low:    "#2B5C85",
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
  const [isFormOpen,   setIsFormOpen]   = useState(false);
  const [drawerTaskId, setDrawerTaskId] = useState<string | null>(null);
  const drawerTask = tasks.find(t => t.id === drawerTaskId) ?? null;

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

        {/* ── HEADER CREME ───────────────────────────────────────────────────── */}
        <div className="max-w-2xl mx-auto w-full px-6 pt-8 pb-0 animate-fade-up">

            {/* Título + botão */}
            <div className="flex items-end justify-between gap-4 pb-5">
              <h1 style={{
                fontFamily: "var(--font-display)",
                fontWeight: 800,
                fontSize: "clamp(2.4rem, 5vw, 3.6rem)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                lineHeight: 0.9,
                color: "var(--ink)",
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
                  color: "var(--ink)",
                  background: "none",
                  border: "1px solid var(--border-strong)",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                <Plus size={12} />
                Nova Tarefa
              </button>
            </div>

            {/* Sub-abas */}
            <div className="flex" style={{ borderBottom: "1px solid var(--border)" }}>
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
                    color: tab === t ? "var(--ink)" : "var(--ink-3)",
                    background: "none",
                    border: "none",
                    borderBottom: tab === t ? "2px solid var(--accent)" : "2px solid transparent",
                    cursor: "pointer",
                    marginBottom: "-1px",
                  }}
                >
                  {label}
                  <span style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "9px",
                    color: tab === t ? "var(--ink-2)" : "var(--ink-3)",
                    minWidth: "16px",
                    textAlign: "center",
                  }}>
                    {count}
                  </span>
                </button>
              ))}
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
            <div className="flex flex-col items-center pt-8 pb-6">
              <svg width="180" height="216" viewBox="0 0 200 240" fill="none" aria-hidden style={{ opacity: 0.6, mixBlendMode: "multiply" }}>
                <path d="M100 230 C100 200, 95 170, 100 140 C105 110, 100 80, 100 50" stroke="#6B8C4F" strokeWidth="3" strokeLinecap="round"/>
                <ellipse cx="72" cy="180" rx="22" ry="12" fill="#7A9E5A" transform="rotate(-40 72 180)" opacity="0.8"/>
                <ellipse cx="65" cy="155" rx="20" ry="11" fill="#8FB567" transform="rotate(-50 65 155)" opacity="0.75"/>
                <ellipse cx="70" cy="130" rx="18" ry="10" fill="#6B8C4F" transform="rotate(-45 70 130)" opacity="0.7"/>
                <ellipse cx="68" cy="108" rx="16" ry="9" fill="#7A9E5A" transform="rotate(-55 68 108)" opacity="0.65"/>
                <ellipse cx="72" cy="88" rx="14" ry="8" fill="#8FB567" transform="rotate(-40 72 88)" opacity="0.6"/>
                <ellipse cx="128" cy="175" rx="22" ry="12" fill="#6B8C4F" transform="rotate(40 128 175)" opacity="0.8"/>
                <ellipse cx="135" cy="150" rx="20" ry="11" fill="#7A9E5A" transform="rotate(50 135 150)" opacity="0.75"/>
                <ellipse cx="130" cy="125" rx="18" ry="10" fill="#8FB567" transform="rotate(45 130 125)" opacity="0.7"/>
                <ellipse cx="132" cy="104" rx="16" ry="9" fill="#6B8C4F" transform="rotate(55 132 104)" opacity="0.65"/>
                <ellipse cx="128" cy="84" rx="14" ry="8" fill="#7A9E5A" transform="rotate(40 128 84)" opacity="0.6"/>
                <ellipse cx="92" cy="60" rx="12" ry="7" fill="#8FB567" transform="rotate(-30 92 60)" opacity="0.6"/>
                <ellipse cx="110" cy="55" rx="12" ry="7" fill="#6B8C4F" transform="rotate(35 110 55)" opacity="0.6"/>
              </svg>
              <p style={{
                fontFamily: "var(--font-script)",
                fontSize: "1.3rem",
                color: "var(--ink-3)",
                marginTop: "8px",
              }}>
                {tab === "todo" ? "Nada pendente. Aproveite." : "Nenhuma tarefa concluída ainda."}
              </p>
              {tab === "todo" && (
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="flex items-center gap-2 transition-opacity hover:opacity-80 mt-4"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "10px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "white",
                    background: "var(--bg-olive)",
                    border: "none",
                    borderRadius: "10px",
                    cursor: "pointer",
                    padding: "10px 20px",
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
                  {/* Task card — Shihab style */}
                  <div
                    className="group flex items-center gap-3"
                    style={{
                      padding: "14px 16px",
                      background: isDone ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.72)",
                      borderRadius: "14px",
                      marginBottom: "8px",
                      borderLeft: `3px solid ${PRIO_DOT[task.priority]}`,
                    }}
                  >
                    {/* Checkbox circular */}
                    <button
                      onClick={() => handleToggle(task)}
                      className="shrink-0 flex items-center justify-center transition-all"
                      style={{
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        border: `1.5px solid ${isDone || isCompleting ? "var(--accent)" : "rgba(30,35,40,0.28)"}`,
                        background: isDone || isCompleting ? "var(--accent)" : "transparent",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                      aria-label={isDone ? "Desmarcar" : "Concluir"}
                    >
                      {(isDone || isCompleting) && (
                        <svg width="9" height="7" viewBox="0 0 8 6" fill="none">
                          <path d="M1 3L3 5L7 1" stroke="#F2ECE1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>

                    {/* Título + data */}
                    <button
                      onClick={() => setDrawerTaskId(task.id)}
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

                    {/* Data — pill */}
                    {task.due_date && (
                      <span
                        className="shrink-0"
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "10px",
                          letterSpacing: "0.08em",
                          color: "var(--ink-3)",
                          background: "rgba(30,35,40,0.06)",
                          padding: "3px 8px",
                          borderRadius: "100px",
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
          background: "var(--bg-olive)",
          border: "none",
          borderRadius: "50%",
        }}
      >
        <Plus size={24} />
      </button>

      {isFormOpen && <TaskForm task={null} onClose={() => setIsFormOpen(false)} />}

      <AnimatePresence>
        {drawerTask && (
          <TaskDrawer task={drawerTask} onClose={() => setDrawerTaskId(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
