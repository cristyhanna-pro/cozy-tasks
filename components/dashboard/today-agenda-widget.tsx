"use client";

import { useMemo } from "react";
import { CalendarCheck, Clock } from "lucide-react";
import { isToday, parseISO, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useTasks } from "@/hooks/use-tasks";
import Link from "next/link";

const PRIORITY_COLOR: Record<string, string> = {
  urgent: "#9B3A3A",
  high: "#2E4475",
  medium: "#B8860B",
  low: "#4A7C59",
};

export function TodayAgendaWidget() {
  const { data: tasks = [], isLoading } = useTasks();

  const todayTasks = useMemo(() => {
    return tasks
      .filter(t => t.due_date && isToday(parseISO(t.due_date)) && t.status !== "done")
      .sort((a, b) => {
        const po = { urgent: 0, high: 1, medium: 2, low: 3 };
        return (po[a.priority] ?? 2) - (po[b.priority] ?? 2);
      });
  }, [tasks]);

  const doneToday = useMemo(() => {
    return tasks.filter(t => t.due_date && isToday(parseISO(t.due_date)) && t.status === "done");
  }, [tasks]);

  if (isLoading) {
    return (
      <div
        className="rounded-2xl p-5 animate-pulse"
        style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.97), rgba(251,248,240,0.95))", border: "1px solid #EDE2C8" }}
      >
        <div className="h-4 w-28 rounded-full bg-parchment-300/60 mb-3" />
        {[1, 2].map(i => <div key={i} className="h-10 rounded-xl bg-parchment-300/40 mb-2" />)}
      </div>
    );
  }

  const today = new Date();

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
        style={{ borderBottom: "1px solid rgba(237,226,200,0.7)", background: "linear-gradient(135deg, rgba(107,191,142,0.05), rgba(107,191,142,0.02))" }}
      >
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(107,191,142,0.12)" }}>
          <CalendarCheck size={14} color="#4A7C59" />
        </div>
        <div className="flex-1">
          <span className="font-ui text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(74,124,89,0.8)" }}>
            Agenda de Hoje
          </span>
          <span className="block font-philosophical text-xs font-light" style={{ color: "rgba(74,124,89,0.5)" }}>
            {format(today, "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </span>
        </div>
        {todayTasks.length > 0 && (
          <span
            className="font-ui text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: "rgba(74,124,89,0.1)", color: "#4A7C59" }}
          >
            {doneToday.length}/{todayTasks.length + doneToday.length}
          </span>
        )}
      </div>

      {/* Conteúdo */}
      <div className="p-4 space-y-1.5">
        {todayTasks.length === 0 && doneToday.length === 0 ? (
          <div className="py-6 text-center">
            <Clock size={24} className="mx-auto mb-2" color="rgba(74,124,89,0.25)" />
            <p className="font-body text-sm italic" style={{ color: "rgba(74,124,89,0.4)" }}>
              Nenhuma tarefa para hoje
            </p>
            <Link href="/tasks">
              <span className="font-ui text-[10px] uppercase tracking-wider" style={{ color: "rgba(74,124,89,0.5)" }}>
                Adicionar tarefas →
              </span>
            </Link>
          </div>
        ) : (
          <>
            {todayTasks.map(task => {
              const pColor = PRIORITY_COLOR[task.priority] ?? "#2E4475";
              return (
                <div
                  key={task.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                  style={{
                    background: `${pColor}06`,
                    border: `1px solid ${pColor}18`,
                    borderLeft: `3px solid ${pColor}`,
                  }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm text-warm-900 truncate">{task.title}</p>
                    {task.description && (
                      <p className="font-body text-xs text-warm-900/40 truncate">{task.description}</p>
                    )}
                  </div>
                  <span
                    className="font-ui text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0"
                    style={{ background: `${pColor}15`, color: pColor }}
                  >
                    {task.priority}
                  </span>
                </div>
              );
            })}

            {doneToday.map(task => (
              <div
                key={task.id}
                className="flex items-center gap-3 px-3 py-2 rounded-xl opacity-50"
                style={{ background: "rgba(74,124,89,0.04)", border: "1px solid rgba(74,124,89,0.1)" }}
              >
                <p className="font-body text-sm text-warm-900/50 truncate line-through flex-1">{task.title}</p>
                <span className="font-ui text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: "rgba(74,124,89,0.1)", color: "#4A7C59" }}>
                  Feito
                </span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
