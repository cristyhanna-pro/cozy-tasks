"use client";

import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useTasks, useUpdateTask, useDeleteTask } from "@/hooks/use-tasks";
import { TaskForm } from "@/components/tasks/task-form";
import { TaskDrawer } from "@/components/tasks/task-drawer";
import { TaskCard } from "@/components/tasks/task-card";
import { CATEGORY_ORDER, PRIORITY_DOT, PRIORITY_LABELS } from "@/lib/validations/task";
import { inRange, type TaskRange } from "@/lib/task-range";
import { localToday } from "@/lib/stock";
import type { Task } from "@/types/database.types";

type Tab      = "todo" | "done";
type PrioFilter = "all" | "urgent" | "high" | "medium" | "low";

const RANGES: [TaskRange, string][] = [["today", "Hoje"], ["week", "Semana"], ["all", "Todas"]];

const EMPTY_TODO: Record<TaskRange, string> = {
  today: "Nada para hoje.",
  week: "Nada para esta semana.",
  all: "Nada pendente. Aproveite.",
};

const SMALL_CAPS: React.CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "10px",
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "var(--ink-3)",
};

export function TasksView() {
  const { data: tasks = [], isLoading } = useTasks();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [tab,         setTab]         = useState<Tab>("todo");
  const [prioFilter,  setPrioFilter]  = useState<PrioFilter>("all");
  const [range,       setRange]       = useState<TaskRange>("today");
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

  const today = localToday();

  const pending = tasks
    .filter(t => t.status !== "done" && t.status !== "cancelled")
    .filter(t => prioFilter === "all" || t.priority === prioFilter)
    .sort((a, b) => {
      const o: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
      return (o[a.priority] ?? 2) - (o[b.priority] ?? 2);
    });

  const todoTasks = pending.filter(t => inRange(t, range, today));

  const doneTasks = tasks
    .filter(t => t.status === "done")
    .filter(t => prioFilter === "all" || t.priority === prioFilter);

  const displayTasks = tab === "todo" ? todoTasks : doneTasks;

  const groups = CATEGORY_ORDER
    .map(c => ({ ...c, tasks: displayTasks.filter(t => (t.category ?? "outros") === c.key) }))
    .filter(g => g.tasks.length > 0);

  return (
    <>
      <div className="flex flex-col min-h-screen" style={{ background: "transparent" }}>

        {/* ── CABEÇALHO ──────────────────────────────────────────────────────── */}
        <div className="max-w-2xl xl:max-w-3xl mx-auto w-full px-4 md:px-6 pt-8 animate-fade-up">
          <div className="flex items-end justify-between gap-4 pb-4">
            <h1 style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "clamp(2.2rem, 7vw, 3.2rem)",
              textTransform: "uppercase",
              letterSpacing: "0.03em",
              lineHeight: 1,
              color: "var(--blue-deep)",
            }}>
              Tarefas
            </h1>
            <button
              onClick={() => setIsFormOpen(true)}
              className="card-float hidden md:flex items-center gap-2 px-4 py-2 font-ui text-xs font-semibold"
              style={{ color: "var(--blue)" }}
            >
              <Plus size={12} />
              Nova Tarefa
            </button>
          </div>

          {tab === "todo" && (
            <div className="flex gap-2 pb-2" role="group" aria-label="Período">
              {RANGES.map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setRange(key)}
                  aria-pressed={range === key}
                  className="card-float px-4 py-2 font-ui text-xs font-semibold"
                  style={range === key ? { background: "var(--blue)", color: "white" } : { color: "var(--ink)" }}
                >
                  {label} {pending.filter(t => inRange(t, key, today)).length}
                </button>
              ))}
            </div>
          )}

          {/* Sub-abas */}
          <div className="flex" style={{ borderBottom: "1px solid var(--divider)" }}>
            {([["todo", "A Fazer", todoTasks.length], ["done", "Feito", doneTasks.length]] as const).map(([t, label, count]) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className="flex items-center gap-2 px-4 py-3"
                style={{
                  ...SMALL_CAPS,
                  color: tab === t ? "var(--blue-deep)" : "var(--ink-3)",
                  borderBottom: tab === t ? "2px solid var(--blue)" : "2px solid transparent",
                  marginBottom: "-1px",
                }}
              >
                {label}
                <span>{count}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── CONTEÚDO ─────────────────────────────────────────────────────── */}
        <div className="flex-1 max-w-2xl xl:max-w-3xl mx-auto w-full px-4 md:px-6 py-4 pb-20 animate-appear delay-1">

          {/* Filtros de prioridade */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4" role="group" aria-label="Filtro de prioridade">
            {(["all", "urgent", "high", "medium", "low"] as PrioFilter[]).map(p => (
              <button
                key={p}
                onClick={() => setPrioFilter(p)}
                aria-pressed={prioFilter === p}
                className="flex items-center gap-1.5 py-1 font-ui text-xs"
                style={{
                  color: prioFilter === p ? "var(--blue-deep)" : "var(--ink-3)",
                  fontWeight: prioFilter === p ? 700 : 400,
                }}
              >
                {p !== "all" && (
                  <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: PRIORITY_DOT[p] }} />
                )}
                {p === "all" ? "Todos" : PRIORITY_LABELS[p]}
              </button>
            ))}
          </div>

          {/* Loading skeleton */}
          {isLoading && (
            <div className="space-y-2">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-14 animate-shimmer" style={{ borderRadius: "var(--radius-card)" }} />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!isLoading && displayTasks.length === 0 && (
            <div className="flex flex-col items-center gap-4 py-10">
              <p className="font-ui text-sm" style={{ color: "var(--ink-3)" }}>
                {tab === "todo" ? EMPTY_TODO[range] : "Nenhuma tarefa concluída ainda."}
              </p>
              {tab === "todo" && (
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="card-float flex items-center gap-2 px-4 py-2 font-ui text-xs font-semibold"
                  style={{ color: "var(--blue)" }}
                >
                  <Plus size={12} />
                  Criar tarefa
                </button>
              )}
            </div>
          )}

          {/* Task list */}
          {!isLoading && groups.map(group => (
            <section key={group.key} className="mb-3">
              <h2 className="mb-2" style={{ ...SMALL_CAPS, fontFamily: "var(--font-display)", fontSize: "11px", letterSpacing: "0.08em" }}>
                {group.label}
              </h2>
              <AnimatePresence mode="popLayout">
                {group.tasks.map(task => (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.22 }}
                  >
                    <TaskCard
                      task={task}
                      today={today}
                      completing={completingIds.has(task.id)}
                      onToggle={handleToggle}
                      onOpen={setDrawerTaskId}
                      onDelete={id => deleteTask.mutate(id)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </section>
          ))}
        </div>
      </div>

      {/* Mobile FAB, above the bottom nav */}
      <button
        onClick={() => setIsFormOpen(true)}
        aria-label="Nova tarefa"
        className="md:hidden fixed right-4 h-12 w-12 rounded-full text-white flex items-center justify-center z-40"
        style={{
          bottom: "calc(max(env(safe-area-inset-bottom), 8px) + 68px)",
          background: "var(--blue)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        <Plus size={24} />
      </button>

      {isFormOpen && <TaskForm task={null} defaultDueDate={range === "all" ? undefined : today} onClose={() => setIsFormOpen(false)} />}

      <AnimatePresence>
        {drawerTask && (
          <TaskDrawer task={drawerTask} onClose={() => setDrawerTaskId(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
