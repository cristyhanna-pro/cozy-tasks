"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Target, Zap, Check, X, Plus, ChevronDown } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import { useDailyFocus, useAddDeepFocus, useCompleteFocusItem, useRemoveFocusItem } from "@/hooks/use-focus";
import { useTasks, useUpdateTask } from "@/hooks/use-tasks";

const PRIORITY_COLOR: Record<string, string> = {
  urgent: "#9B3A3A",
  high: "#2E4475",
  medium: "#B8860B",
  low: "#4A7C59",
};

export function DeepFocusCard() {
  const { data: items = [], isLoading } = useDailyFocus();
  const { data: tasks = [] } = useTasks();
  const addDeep = useAddDeepFocus();
  const complete = useCompleteFocusItem();
  const remove = useRemoveFocusItem();
  const updateTask = useUpdateTask();

  const [showPicker, setShowPicker] = useState(false);

  const deepItems = items.filter(i => i.type === "deep");
  const canAdd = deepItems.length < 2;

  const pendingTasks = tasks.filter(
    t => t.status !== "done" && !deepItems.some(d => d.task_id === t.id)
  );

  async function handlePickTask(taskId: string, title: string) {
    await addDeep.mutateAsync({ taskId, title });
    setShowPicker(false);
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl p-5 space-y-3 animate-pulse" style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.97), rgba(251,248,240,0.95))", border: "1px solid #EDE2C8" }}>
        <div className="h-4 w-32 rounded-full bg-parchment-300/60" />
        <div className="h-16 rounded-xl bg-parchment-300/40" />
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: "linear-gradient(135deg, rgba(255,255,255,0.98), rgba(251,248,240,0.96))",
        border: "1px solid #EDE2C8",
        boxShadow: "0 2px 16px rgba(10,15,28,0.06)",
      }}
    >
      {/* Cabeçalho */}
      <div
        className="flex items-center gap-2.5 px-5 py-3.5"
        style={{ borderBottom: "1px solid rgba(237,226,200,0.7)", background: "linear-gradient(135deg, rgba(46,68,117,0.05), rgba(46,68,117,0.02))" }}
      >
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(46,68,117,0.1)" }}>
          <Target size={14} color="#2E4475" />
        </div>
        <span className="font-ui text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(46,68,117,0.7)" }}>
          Hoje, só isso
        </span>
        <span
          className="ml-auto font-ui text-[10px] font-semibold px-2 py-0.5 rounded-full"
          style={{ background: "rgba(46,68,117,0.1)", color: "#2E4475" }}
        >
          {deepItems.length}/2
        </span>
      </div>

      {/* Slots */}
      <div className="p-4 space-y-2.5">
        <AnimatePresence mode="popLayout">
          {deepItems.map((item, idx) => {
            const task = item.tasks;
            const title = task?.title ?? item.title ?? "Tarefa";
            const priority = task?.priority ?? "medium";
            const pColor = PRIORITY_COLOR[priority] ?? "#2E4475";
            const linked = tasks.find(t => t.id === item.task_id);
            // Done here or in the task list: both count.
            const isDone = !!item.completed_at || linked?.status === "done";

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.25 }}
                className={clsx("flex items-center gap-3 px-4 py-3 rounded-xl transition-all", isDone && "opacity-60")}
                style={{
                  background: isDone ? "rgba(74,124,89,0.05)" : `${pColor}08`,
                  border: `1px solid ${isDone ? "rgba(74,124,89,0.2)" : `${pColor}22`}`,
                  borderLeft: `3px solid ${isDone ? "#4A7C59" : pColor}`,
                }}
              >
                {/* Número */}
                <span
                  className="font-philosophical text-lg font-light shrink-0 w-5 text-center"
                  style={{ color: isDone ? "#4A7C59" : pColor }}
                >
                  {idx + 1}
                </span>

                {/* Título */}
                <p className={clsx("font-body text-sm text-warm-900 flex-1 truncate", isDone && "line-through text-warm-900/50")}>
                  {title}
                </p>

                {/* Ações */}
                <div className="flex items-center gap-1 shrink-0">
                  {/* Modo Túnel */}
                  {!isDone && (
                    <Link href={`/tunnel/${item.task_id ?? item.id}`}>
                      <button
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-ui text-[10px] font-semibold transition-all hover:scale-105"
                        style={{ background: "linear-gradient(135deg, #131D33, #2E4475)", color: "#A8C4E8" }}
                      >
                        <Zap size={10} />
                        Túnel
                      </button>
                    </Link>
                  )}

                  {/* Concluir */}
                  <button
                    onClick={() => {
                      // Keep the linked task in step, so the day's counter moves too.
                      // Only write when its status actually changes: an update bumps updated_at,
                      // which the dashboard reads as the completion date.
                      if (isDone) {
                        if (item.completed_at) complete.mutate({ id: item.id, completed: true });
                        if (linked?.status === "done") updateTask.mutate({ id: linked.id, data: { status: "todo" } });
                      } else {
                        complete.mutate({ id: item.id, completed: false });
                        if (linked) updateTask.mutate({ id: linked.id, data: { status: "done" } });
                        navigator.vibrate?.(15);
                      }
                    }}
                    aria-label={isDone ? "Desmarcar" : "Concluir"}
                    className="w-6 h-6 rounded-lg flex items-center justify-center transition-all"
                    style={{
                      background: isDone ? "rgba(74,124,89,0.15)" : "rgba(74,124,89,0.08)",
                      border: "1px solid rgba(74,124,89,0.2)",
                    }}
                  >
                    <Check size={11} color="#4A7C59" />
                  </button>

                  {/* Remover */}
                  <button
                    onClick={() => remove.mutate(item.id)}
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-warm-900/25 hover:text-warm-900/60 transition-colors"
                  >
                    <X size={11} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Slots vazios */}
        {Array.from({ length: 2 - deepItems.length }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="flex items-center gap-3 px-4 py-3 rounded-xl"
            style={{
              border: "1.5px dashed rgba(46,68,117,0.15)",
              background: "rgba(46,68,117,0.02)",
            }}
          >
            <span className="font-philosophical text-lg font-light w-5 text-center" style={{ color: "rgba(46,68,117,0.2)" }}>
              {deepItems.length + i + 1}
            </span>
            <p className="font-body text-sm italic" style={{ color: "rgba(46,68,117,0.3)" }}>
              {deepItems.length + i === 0 ? "Escolha 1 coisa para hoje" : "Se der, mais uma"}
            </p>
          </div>
        ))}

        {/* Botão adicionar */}
        {canAdd && (
          <div className="relative">
            <button
              onClick={() => setShowPicker(!showPicker)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl font-ui text-xs font-semibold transition-all"
              style={{
                background: "linear-gradient(135deg, rgba(46,68,117,0.08), rgba(46,68,117,0.04))",
                border: "1px solid rgba(46,68,117,0.15)",
                color: "#2E4475",
              }}
            >
              <Plus size={12} />
              Escolher da lista
              <ChevronDown size={11} className={clsx("transition-transform", showPicker && "rotate-180")} />
            </button>

            <AnimatePresence>
              {showPicker && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl overflow-hidden py-1 max-h-48 overflow-y-auto"
                  style={{
                    background: "linear-gradient(135deg, rgba(255,255,255,0.99), rgba(251,248,240,0.98))",
                    border: "1px solid #EDE2C8",
                    boxShadow: "0 8px 24px rgba(10,15,28,0.12)",
                  }}
                >
                  {pendingTasks.length === 0 ? (
                    <p className="px-4 py-3 font-body text-sm text-warm-900/40 text-center italic">
                      Nenhuma tarefa pendente
                    </p>
                  ) : (
                    pendingTasks.slice(0, 8).map(task => {
                      const pColor = PRIORITY_COLOR[task.priority] ?? "#2E4475";
                      return (
                        <button
                          key={task.id}
                          onClick={() => handlePickTask(task.id, task.title)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 font-body text-sm text-warm-900 hover:bg-parchment-100 transition-colors text-left"
                        >
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: pColor }} />
                          <span className="truncate">{task.title}</span>
                        </button>
                      );
                    })
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
