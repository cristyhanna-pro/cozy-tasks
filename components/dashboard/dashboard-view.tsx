"use client";

import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTasks, useUpdateTask, useCreateTask } from "@/hooks/use-tasks";
import { useFeedPhotos } from "@/hooks/use-mural";
import { splitHome } from "@/lib/home";
import { localToday } from "@/lib/stock";
import type { Task } from "@/types/database.types";
import { BuySoonWidget } from "@/components/dashboard/buy-soon-widget";
import { FeedHeader, FeedMasonry } from "@/components/dashboard/today-feed";
import { LaterList } from "@/components/dashboard/later-list";
import { GoalsCard } from "@/components/goals/goals-card";

function getReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("cozy_reduced_motion") === "true";
}

export function DashboardView() {
  const { data: tasks = [], isLoading } = useTasks();
  const { data: feedPhotos } = useFeedPhotos();
  const updateTask  = useUpdateTask();
  const createTask  = useCreateTask();

  const today = localToday();
  const { feed, later } = useMemo(() => splitHome(tasks, today), [tasks, today]);

  // Pins being completed (400ms before the mutation): blocks double taps, unblurs early.
  const [completingIds, setCompletingIds] = useState<Set<string>>(new Set());

  // Configurações
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    setReducedMotion(getReducedMotion());
  }, []);

  // "Concluída · Desfazer"
  const [undoTask, setUndoTask] = useState<Task | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (undoTimer.current) clearTimeout(undoTimer.current); }, []);
  const stopUndoTimer = useCallback(() => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
  }, []);
  const startUndoTimer = useCallback(() => {
    stopUndoTimer();
    undoTimer.current = setTimeout(() => setUndoTask(null), 4000);
  }, [stopUndoTimer]);

  const handleToggle = useCallback((task: Task) => {
    if (task.status === "done") {
      updateTask.mutate({ id: task.id, data: { status: "todo" } });
      return;
    }
    if (completingIds.has(task.id)) return; // double tap within the 400ms animation
    setCompletingIds(s => new Set([...s, task.id]));
    navigator.vibrate?.(15);
    setTimeout(() => {
      updateTask.mutate({ id: task.id, data: { status: "done" } });
      setUndoTask(task);
      if (undoTimer.current) clearTimeout(undoTimer.current);
      startUndoTimer();
    }, 400);
    setTimeout(() => {
      setCompletingIds(s => { const n = new Set(s); n.delete(task.id); return n; });
    }, 600);
  }, [updateTask, completingIds, startUndoTimer]);

  function handleUndo() {
    if (!undoTask) return;
    updateTask.mutate({ id: undoTask.id, data: { status: undoTask.status } });
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndoTask(null);
  }

  // Captura rápida: cria a tarefa para hoje
  async function handleCapture(title: string, priority: "low" | "high") {
    const res = await createTask.mutateAsync({
      values: {
        title,
        status: "todo",
        priority,
        due_date: localToday(),
        category: "outros",
      },
    });
    // The action reports failure as { error }, not by throwing; the tile catches this.
    if ("error" in res && res.error) throw new Error(res.error);
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 max-w-3xl xl:max-w-7xl mx-auto w-full px-4 pt-8 pb-6 space-y-5">
        <FeedHeader feed={feed} loading={isLoading} reducedMotion={reducedMotion} />

        <GoalsCard />

        {isLoading ? (
          <div className="h-40 animate-shimmer" style={{ borderRadius: "16px" }} />
        ) : (
          <FeedMasonry
            feed={feed}
            today={today}
            photos={feedPhotos?.photos ?? {}}
            completingIds={completingIds}
            reducedMotion={reducedMotion}
            onToggle={handleToggle}
            onCapture={handleCapture}
          />
        )}

        <LaterList tasks={later} today={today} onToggle={handleToggle} />

        <BuySoonWidget />
      </div>

      {/* Live region stays mounted so screen readers announce the toast. */}
      <div role="status" aria-live="polite">
      <AnimatePresence>
        {undoTask && (
          <motion.div
            onMouseEnter={stopUndoTimer}
            onMouseLeave={startUndoTimer}
            onFocus={stopUndoTimer}
            onBlur={startUndoTimer}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            className="fixed left-1/2 -translate-x-1/2 bottom-20 md:bottom-6 z-50 flex items-center gap-4"
            style={{
              background: "var(--blue-deep)",
              color: "#FFFFFF",
              borderRadius: "100px",
              padding: "10px 12px 10px 18px",
              fontFamily: "var(--font-body)",
              fontSize: "14px",
              boxShadow: "var(--shadow-float)",
            }}
          >
            <span>Concluída</span>
            <button
              onClick={handleUndo}
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "14px",
                fontWeight: 600,
                color: "var(--gold)",
                background: "none",
                border: "none",
                padding: "6px 8px",
                minHeight: "36px",
                cursor: "pointer",
              }}
            >
              Desfazer
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
