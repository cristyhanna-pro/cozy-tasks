"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Check, X, Plus } from "lucide-react";
import { clsx } from "clsx";
import { useDailyFocus, useAddQuickTask, useCompleteFocusItem, useRemoveFocusItem } from "@/hooks/use-focus";

export function QuickTasksWidget() {
  const { data: items = [], isLoading } = useDailyFocus();
  const addQuick = useAddQuickTask();
  const complete = useCompleteFocusItem();
  const remove = useRemoveFocusItem();

  const [inputValue, setInputValue] = useState("");
  const [showInput, setShowInput] = useState(false);

  const quickItems = items.filter(i => i.type === "quick");
  const doneCount = quickItems.filter(i => !!i.completed_at).length;

  async function handleAdd() {
    const title = inputValue.trim();
    if (!title) return;
    await addQuick.mutateAsync(title);
    setInputValue("");
    setShowInput(false);
  }

  if (isLoading) return null;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: "linear-gradient(135deg, rgba(255,255,255,0.98), rgba(251,248,240,0.96))",
        border: "1px solid #EDE2C8",
        boxShadow: "0 2px 12px rgba(10,15,28,0.05)",
      }}
    >
      {/* Cabeçalho */}
      <div
        className="flex items-center gap-2.5 px-5 py-3.5"
        style={{ borderBottom: "1px solid rgba(237,226,200,0.7)", background: "linear-gradient(135deg, rgba(184,134,11,0.05), rgba(184,134,11,0.02))" }}
      >
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(184,134,11,0.1)" }}>
          <Zap size={14} color="#B8860B" />
        </div>
        <span className="font-ui text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(184,134,11,0.8)" }}>
          Rápido & Urgente
        </span>
        {quickItems.length > 0 && (
          <span
            className="ml-auto font-ui text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: "rgba(184,134,11,0.1)", color: "#B8860B" }}
          >
            {doneCount}/{quickItems.length}
          </span>
        )}
      </div>

      {/* Lista */}
      <div className="p-4 space-y-1.5">
        <AnimatePresence mode="popLayout">
          {quickItems.map(item => {
            const isDone = !!item.completed_at;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl group"
                style={{
                  background: isDone ? "rgba(74,124,89,0.04)" : "rgba(184,134,11,0.04)",
                  border: `1px solid ${isDone ? "rgba(74,124,89,0.12)" : "rgba(184,134,11,0.12)"}`,
                }}
              >
                {/* Checkbox */}
                <button
                  onClick={() => complete.mutate({ id: item.id, completed: isDone })}
                  className={clsx(
                    "w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all border",
                    isDone
                      ? "border-green-700/40 bg-green-700/15"
                      : "border-amber-700/30 bg-transparent hover:bg-amber-700/10"
                  )}
                >
                  {isDone && <Check size={10} color="#4A7C59" strokeWidth={3} />}
                </button>

                {/* Título */}
                <span className={clsx(
                  "font-body text-sm flex-1 truncate",
                  isDone ? "line-through text-warm-900/40" : "text-warm-900"
                )}>
                  {item.tasks?.title ?? item.title ?? ""}
                </span>

                {/* Remover */}
                <button
                  onClick={() => remove.mutate(item.id)}
                  className="opacity-0 group-hover:opacity-100 w-5 h-5 flex items-center justify-center rounded-lg text-warm-900/30 hover:text-warm-900/70 transition-all shrink-0"
                >
                  <X size={10} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Empty state */}
        {quickItems.length === 0 && !showInput && (
          <p className="font-body text-sm italic text-center py-3" style={{ color: "rgba(184,134,11,0.4)" }}>
            Nenhuma tarefa rápida hoje
          </p>
        )}

        {/* Input nova tarefa */}
        <AnimatePresence>
          {showInput && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 overflow-hidden"
            >
              <input
                autoFocus
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") handleAdd();
                  if (e.key === "Escape") { setShowInput(false); setInputValue(""); }
                }}
                placeholder="Nome da tarefa rápida..."
                className="flex-1 px-3 py-2 rounded-xl font-body text-sm text-warm-900 outline-none"
                style={{ background: "#F5EFE0", border: "1px solid rgba(184,134,11,0.2)" }}
              />
              <button
                onClick={handleAdd}
                disabled={!inputValue.trim() || addQuick.isPending}
                className="px-3 py-2 rounded-xl font-ui text-xs font-semibold text-white disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #B8860B, #D4A843)" }}
              >
                OK
              </button>
              <button
                onClick={() => { setShowInput(false); setInputValue(""); }}
                className="px-2 py-2 rounded-xl font-ui text-xs text-warm-900/40"
              >
                <X size={13} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Botão add */}
        {!showInput && (
          <button
            onClick={() => setShowInput(true)}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl font-ui text-xs font-medium transition-colors"
            style={{ color: "rgba(184,134,11,0.6)", border: "1.5px dashed rgba(184,134,11,0.2)" }}
          >
            <Plus size={12} />
            Adicionar tarefa rápida
          </button>
        )}
      </div>
    </div>
  );
}
