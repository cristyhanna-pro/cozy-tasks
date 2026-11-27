"use client";

import { useState } from "react";
import { motion, AnimatePresence, cubicBezier } from "framer-motion";

const ease = cubicBezier(0.25, 0.46, 0.45, 0.94);
import { Plus } from "lucide-react";
import { useTasks } from "@/hooks/use-tasks";
import { TaskCard } from "@/components/tasks/task-card";
import { TaskForm } from "@/components/tasks/task-form";
import type { Task } from "@/types/database.types";

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease } },
  exit: { opacity: 0, x: -10, transition: { duration: 0.2 } },
};

const PHILOSOPHICAL_QUOTES = [
  "Nada grandioso nasce sem esforço. Cada tarefa é um tijolo na catedral que você está construindo.",
  "A mente que se expande para uma nova ideia nunca volta ao seu tamanho original.",
  "Ordem é a primeira lei do paraíso — e o primeiro passo da produtividade.",
];

export function TasksView() {
  const { data: tasks, isLoading } = useTasks();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  function openCreate() {
    setEditingTask(null);
    setIsFormOpen(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingTask(null);
  }

  const pending = tasks?.filter((t) => t.status !== "done" && t.status !== "cancelled") ?? [];
  const done = tasks?.filter((t) => t.status === "done") ?? [];

  const quoteIndex = new Date().getDate() % PHILOSOPHICAL_QUOTES.length;

  return (
    <>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="hidden md:flex items-center justify-between">
          <h1 className="font-philosophical text-3xl text-primary-700 font-light">
            Tarefas
          </h1>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-700 text-white font-ui text-sm font-medium rounded-xl hover:bg-primary-700/90 transition-colors"
          >
            <Plus size={16} />
            Nova Tarefa
          </button>
        </div>

        {/* Loading skeletons */}
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-parchment-200 animate-pulse" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && tasks?.length === 0 && (
          <div className="py-16 text-center space-y-4">
            <div className="animate-neural-pulse w-16 h-16 rounded-full bg-primary-700/10 mx-auto flex items-center justify-center">
              <span className="font-philosophical text-3xl text-primary-700/40">∅</span>
            </div>
            <blockquote className="quote-block mx-auto max-w-xs">
              <p className="font-philosophical text-base text-primary-700/70 italic leading-relaxed">
                &ldquo;{PHILOSOPHICAL_QUOTES[quoteIndex]}&rdquo;
              </p>
            </blockquote>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-5 py-3 bg-primary-700 text-white font-ui text-sm font-medium rounded-xl hover:bg-primary-700/90 transition-colors"
            >
              <Plus size={16} />
              Criar primeira tarefa
            </button>
          </div>
        )}

        {/* Pending tasks */}
        {pending.length > 0 && (
          <section className="space-y-2">
            <p className="font-ui text-xs font-medium text-warm-900/40 uppercase tracking-wider px-1">
              Pendentes · {pending.length}
            </p>
            <motion.div variants={listVariants} initial="hidden" animate="show" className="space-y-2">
              <AnimatePresence mode="popLayout">
                {pending.map((task) => (
                  <motion.div key={task.id} variants={itemVariants} layout>
                    <TaskCard task={task} onEdit={openEdit} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </section>
        )}

        {/* Completed tasks */}
        {done.length > 0 && (
          <section className="space-y-2">
            <p className="font-ui text-xs font-medium text-warm-900/40 uppercase tracking-wider px-1">
              Concluídas · {done.length}
            </p>
            <motion.div variants={listVariants} initial="hidden" animate="show" className="space-y-2">
              <AnimatePresence mode="popLayout">
                {done.map((task) => (
                  <motion.div key={task.id} variants={itemVariants} layout>
                    <TaskCard task={task} onEdit={openEdit} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </section>
        )}
      </div>

      {/* Mobile FAB */}
      <button
        onClick={openCreate}
        aria-label="Nova tarefa"
        className="md:hidden fixed bottom-20 right-4 w-14 h-14 bg-primary-700 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-primary-700/90 transition-colors z-40"
      >
        <Plus size={24} />
      </button>

      {/* Create / Edit modal */}
      {isFormOpen && (
        <TaskForm task={editingTask} onClose={closeForm} />
      )}
    </>
  );
}
