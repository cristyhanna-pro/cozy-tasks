"use client";

import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, isToday, isPast,
  parseISO, addDays, startOfDay,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { useTasks, useUpdateTask } from "@/hooks/use-tasks";
import { TaskForm } from "@/components/tasks/task-form";
import type { Task } from "@/types/database.types";

type ViewMode = "month" | "week";

const WEEKDAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

const PRIO_DOT: Record<string, string> = {
  urgent: "#C94040",
  high:   "#E07B3A",
  medium: "#E6B84E",
  low:    "#5A7D35",
};

const PRIO_LABEL: Record<string, string> = {
  urgent: "Urgente",
  high:   "Alta",
  medium: "Média",
  low:    "Baixa",
};

/** Desenha um arco SVG de consistência ao redor do número do dia */
function ConsistencyRing({ rate, size = 26 }: { rate: number; size?: number }) {
  const r  = (size - 2) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const dash = (rate / 100) * circumference;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      aria-hidden
    >
      {/* Track */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(104,120,134,0.18)" strokeWidth="1.5" />
      {/* Fill */}
      {rate > 0 && (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={rate >= 70 ? "var(--aura-gold)" : "rgba(104,120,134,0.6)"}
          strokeWidth="1.5"
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap="butt"
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      )}
    </svg>
  );
}

export function CalendarView() {
  const [currentDate,  setCurrentDate]  = useState(new Date());
  const [viewMode,     setViewMode]     = useState<ViewMode>("month");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isFormOpen,   setIsFormOpen]   = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [draggingId,   setDraggingId]   = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const { data: tasks = [] } = useTasks();
  const updateTask = useUpdateTask();

  // Dias do grid
  const calendarDays = useMemo(() => {
    if (viewMode === "week") {
      const start = startOfWeek(currentDate, { weekStartsOn: 0 });
      return eachDayOfInterval({ start, end: addDays(start, 6) });
    }
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 0 });
    const end   = endOfWeek(endOfMonth(currentDate),     { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [currentDate, viewMode]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      if (!task.due_date) continue;
      const key = task.due_date.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(task);
    }
    return map;
  }, [tasks]);

  function prev() {
    setSelectedDate(null);
    setCurrentDate(d =>
      viewMode === "week"
        ? addDays(d, -7)
        : new Date(d.getFullYear(), d.getMonth() - 1, 1)
    );
  }
  function next() {
    setSelectedDate(null);
    setCurrentDate(d =>
      viewMode === "week"
        ? addDays(d, 7)
        : new Date(d.getFullYear(), d.getMonth() + 1, 1)
    );
  }

  const selectedDateTasks = useMemo(() => {
    if (!selectedDate) return [];
    return tasksByDate.get(format(selectedDate, "yyyy-MM-dd")) ?? [];
  }, [selectedDate, tasksByDate]);

  const defaultDueDate = selectedDate ? format(selectedDate, "yyyy-MM-dd") : undefined;

  const headerLabel = viewMode === "month"
    ? format(currentDate, "MMMM yyyy", { locale: ptBR })
    : (() => {
        const start = startOfWeek(currentDate, { weekStartsOn: 0 });
        const end   = addDays(start, 6);
        return `${format(start, "d")}–${format(end, "d 'de' MMMM", { locale: ptBR })}`;
      })();

  return (
    <>
      <div className="flex flex-col min-h-screen" style={{ background: "transparent" }}>

        {/* ── HEADER CREME ───────────────────────────────────────────────────── */}
        <div className="max-w-2xl mx-auto w-full px-6 pt-8 pb-0 animate-fade-up">

            {/* Título + controles */}
            <div className="flex items-end justify-between gap-4 pb-5">
              <div className="flex items-center gap-3">
                <button onClick={prev} aria-label="Anterior"
                  className="transition-opacity hover:opacity-70"
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink)" }}>
                  <ChevronLeft size={20} />
                </button>

                <h1 style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  fontSize: "clamp(1.6rem, 4vw, 2.8rem)",
                  letterSpacing: "0.06em",
                  lineHeight: 0.9,
                  color: "var(--ink)",
                  textTransform: "capitalize",
                }}>
                  {headerLabel}
                </h1>

                <button onClick={next} aria-label="Próximo"
                  className="transition-opacity hover:opacity-70"
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink)" }}>
                  <ChevronRight size={20} />
                </button>
              </div>

              {/* Toggle Mês/Semana + Nova Tarefa */}
              <div className="flex items-center gap-3">
                <div style={{ display: "flex", border: "1px solid var(--border)", borderRadius: "8px", overflow: "hidden" }}>
                  {(["month", "week"] as ViewMode[]).map(m => (
                    <button key={m} onClick={() => setViewMode(m)}
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "9px",
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: viewMode === m ? "white" : "var(--ink-3)",
                        background: viewMode === m ? "var(--bg-olive)" : "transparent",
                        border: "none",
                        cursor: "pointer",
                        padding: "5px 10px",
                        transition: "all 0.15s",
                      }}>
                      {m === "month" ? "Mês" : "Sem"}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => { setSelectedTask(null); setIsFormOpen(true); }}
                  className="hidden md:flex items-center gap-1.5 transition-opacity hover:opacity-80"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "10px",
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "var(--ink)",
                    background: "none",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "8px",
                    padding: "6px 12px",
                    cursor: "pointer",
                  }}>
                  <Plus size={11} /> Nova
                </button>
              </div>
            </div>

            {/* Dias da semana */}
            <div
              className="grid grid-cols-7"
              style={{ borderTop: "1px solid var(--border)" }}
            >
              {WEEKDAYS.map(day => (
                <div key={day} className="py-2 text-center" style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "var(--ink-3)",
                }}>
                  {day}
                </div>
              ))}
            </div>
        </div>

        {/* ── FAIXA SEMANAL HORIZONTAL (Shihab schedule-inspired) ─────────── */}
        {(() => {
          const today = new Date();
          const stripStart = startOfWeek(today, { weekStartsOn: 0 });
          const weekDays = eachDayOfInterval({ start: stripStart, end: addDays(stripStart, 6) });

          return (
            <div
              style={{
                background: "var(--surface)",
                borderTop: "1px solid var(--border)",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div className="max-w-2xl mx-auto">
                <div className="grid grid-cols-7">
                  {weekDays.map((day) => {
                    const isT = isToday(day);
                    const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
                    const dayKey = format(day, "yyyy-MM-dd");
                    const dayTaskList = tasksByDate.get(dayKey) ?? [];
                    const allDone = dayTaskList.length > 0 && dayTaskList.every(t => t.status === "done");

                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => {
                          const newDate = isSelected ? null : day;
                          setSelectedDate(newDate);
                          if (newDate) setCurrentDate(newDate);
                        }}
                        className="flex flex-col items-center pt-3 pb-3 transition-colors"
                        style={{
                          background: isSelected ? "rgba(58,84,34,0.06)" : "transparent",
                          borderTop: "none",
                          borderLeft: "none",
                          borderRight: "none",
                          borderBottom: isSelected ? "2px solid var(--accent)" : "2px solid transparent",
                          cursor: "pointer",
                          outline: "none",
                        }}
                      >
                        <span style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "8px",
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                          color: isT ? "var(--accent)" : "var(--ink-3)",
                          marginBottom: "5px",
                          display: "block",
                        }}>
                          {format(day, "EEE", { locale: ptBR }).toUpperCase().slice(0, 3)}
                        </span>
                        <span style={{
                          fontFamily: "var(--font-display)",
                          fontWeight: isT ? 800 : 400,
                          fontSize: "1.3rem",
                          letterSpacing: "0.04em",
                          lineHeight: 1,
                          color: isT
                            ? "white"
                            : isSelected
                            ? "var(--accent)"
                            : "var(--ink-2)",
                          background: isT ? "var(--bg-olive)" : "transparent",
                          borderRadius: isT ? "50%" : "0",
                          width: isT ? "32px" : "auto",
                          height: isT ? "32px" : "auto",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}>
                          {format(day, "d")}
                        </span>
                        <div style={{ marginTop: "5px", height: "5px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          {dayTaskList.length > 0 && (
                            <span style={{
                              width: "4px",
                              height: "4px",
                              borderRadius: "50%",
                              background: allDone ? "var(--accent)" : "var(--ink-3)",
                              display: "block",
                            }} />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ── GRADE ─────────────────────────────────────────────────────────── */}
        <div className="max-w-2xl mx-auto w-full px-6 py-4 space-y-4 animate-appear delay-1">
          <div
            className="grid grid-cols-7"
            style={{ border: "1px solid var(--hairline-paper)" }}
          >
            {calendarDays.map((day, i) => {
              const key            = format(day, "yyyy-MM-dd");
              const dayTasks       = tasksByDate.get(key) ?? [];
              const isCurrentMonth = viewMode === "week" ? true : isSameMonth(day, currentDate);
              const isSelected     = selectedDate ? isSameDay(day, selectedDate) : false;
              const isT            = isToday(day);
              const isDragOver     = dragOverDate === key;
              const isPastDay      = isPast(startOfDay(day)) && !isT;

              // Consistency ring data for past days
              const totalTasks    = dayTasks.length;
              const doneTasks     = dayTasks.filter(t => t.status === "done").length;
              const consistencyRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
              const showRing      = isPastDay && totalTasks > 0;

              return (
                <div
                  key={i}
                  onClick={() => setSelectedDate(isSelected ? null : day)}
                  onDragOver={e => { e.preventDefault(); setDragOverDate(key); }}
                  onDragLeave={e => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverDate(null);
                  }}
                  onDrop={e => {
                    e.preventDefault();
                    const taskId = e.dataTransfer.getData("taskId");
                    if (taskId) updateTask.mutate({ id: taskId, data: { due_date: key } });
                    setDraggingId(null);
                    setDragOverDate(null);
                  }}
                  className="relative flex flex-col items-center pt-2 pb-1.5 cursor-pointer transition-colors"
                  style={{
                    minHeight: viewMode === "week" ? "96px" : "72px",
                    borderRight: "1px solid var(--border)",
                    borderBottom: "1px solid var(--border)",
                    background: isDragOver
                      ? "rgba(58,84,34,0.08)"
                      : isSelected
                      ? "rgba(58,84,34,0.05)"
                      : !isCurrentMonth
                      ? "rgba(26,26,26,0.03)"
                      : "transparent",
                    outline: isDragOver ? "1px solid var(--accent)" : "none",
                    outlineOffset: "-1px",
                  }}
                >
                  {/* Consistency ring (dias passados) */}
                  {showRing && (
                    <div style={{ position: "relative", width: "26px", height: "26px" }}>
                      <ConsistencyRing rate={consistencyRate} size={26} />
                      <span
                        style={{
                          position: "absolute",
                          inset: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontFamily: "var(--font-mono)",
                          fontSize: "11px",
                          color: !isCurrentMonth ? "var(--ink-3)" : "var(--ink)",
                          fontWeight: 400,
                        }}
                      >
                        {format(day, "d")}
                      </span>
                    </div>
                  )}

                  {/* Número do dia normal */}
                  {!showRing && (
                    <span
                      style={{
                        width: "26px",
                        height: "26px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: "var(--font-mono)",
                        fontSize: "11px",
                        fontWeight: isT ? 700 : 400,
                        color: isT
                          ? "white"
                          : !isCurrentMonth
                          ? "var(--ink-3)"
                          : "var(--ink)",
                        background: isT ? "var(--bg-olive)" : "transparent",
                        borderRadius: isT ? "50%" : "0",
                      }}
                    >
                      {format(day, "d")}
                    </span>
                  )}

                  {/* Dots de tarefas */}
                  {dayTasks.length > 0 && (
                    <div className="flex gap-0.5 mt-1 flex-wrap justify-center px-1">
                      {dayTasks.slice(0, 3).map(t => (
                        <span
                          key={t.id}
                          draggable
                          onDragStart={e => {
                            e.dataTransfer.setData("taskId", t.id);
                            e.stopPropagation();
                            setDraggingId(t.id);
                          }}
                          onDragEnd={() => setDraggingId(null)}
                          title={t.title}
                          style={{
                            width: "4px",
                            height: "4px",
                            background: PRIO_DOT[t.priority] ?? "var(--ink-3)",
                            opacity: draggingId === t.id ? 0.3 : 1,
                            display: "inline-block",
                            cursor: "grab",
                          }}
                        />
                      ))}
                      {dayTasks.length > 3 && (
                        <span style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "7px",
                          lineHeight: 1,
                          color: "var(--ink-3)",
                        }}>
                          +{dayTasks.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legenda */}
          <div className="flex items-center gap-4 flex-wrap">
            {Object.entries(PRIO_DOT).map(([p, color]) => (
              <div key={p} className="flex items-center gap-1.5">
                <span style={{
                  width: "5px",
                  height: "5px",
                  background: color,
                  display: "inline-block",
                }} />
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "var(--ink-3)",
                }}>
                  {PRIO_LABEL[p]}
                </span>
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12">
                <circle cx="6" cy="6" r="4.5" fill="none" stroke="var(--aura-gold)" strokeWidth="1.5" strokeDasharray="4 4" />
              </svg>
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "var(--ink-3)",
              }}>
                Meta atingida
              </span>
            </div>
          </div>

          {/* Painel da data selecionada */}
          <AnimatePresence>
            {selectedDate && (
              <motion.section
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                <div
                  className="flex items-center justify-between px-4 py-4"
                  style={{ border: "1px solid var(--hairline-paper)", background: "var(--surface-2)" }}
                >
                  <div>
                    <p style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "9px",
                      letterSpacing: "0.22em",
                      textTransform: "uppercase",
                      color: "var(--ink-3)",
                      marginBottom: "4px",
                    }}>
                      Data selecionada
                    </p>
                    <p style={{
                      fontFamily: "var(--font-display)",
                      fontWeight: 300,
                      fontSize: "1.3rem",
                      letterSpacing: "0.04em",
                      color: "var(--ink)",
                    }}>
                      {format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR })}
                    </p>
                  </div>
                  <button
                    onClick={() => { setSelectedTask(null); setIsFormOpen(true); }}
                    className="flex items-center gap-1.5 transition-opacity hover:opacity-70"
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "9px",
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: "var(--ink)",
                      background: "none",
                      border: "1px solid var(--hairline-paper)",
                      cursor: "pointer",
                      padding: "6px 10px",
                    }}
                  >
                    <Plus size={11} /> Tarefa
                  </button>
                </div>

                {selectedDateTasks.length === 0 ? (
                  <p style={{
                    fontFamily: "var(--font-script)",
                    fontSize: "1rem",
                    color: "var(--ink-3)",
                    padding: "16px 4px",
                  }}>
                    Nenhuma tarefa para este dia.
                  </p>
                ) : (
                  <div>
                    {selectedDateTasks.map(task => (
                      <div
                        key={task.id}
                        onClick={() => { setSelectedTask(task); setIsFormOpen(true); }}
                        className="flex items-center gap-3 py-2.5 cursor-pointer transition-opacity hover:opacity-70"
                        style={{ borderBottom: "1px solid var(--hairline-paper)" }}
                      >
                        <span style={{
                          width: "5px",
                          height: "5px",
                          background: PRIO_DOT[task.priority] ?? "var(--ink-3)",
                          display: "inline-block",
                          flexShrink: 0,
                        }} />
                        <span style={{
                          flex: 1,
                          fontFamily: "var(--font-body)",
                          fontSize: "13px",
                          color: task.status === "done" ? "var(--ink-3)" : "var(--ink)",
                          textDecoration: task.status === "done" ? "line-through" : "none",
                        }}>
                          {task.title}
                        </span>
                        <span style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: "9px",
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                          color: "var(--ink-3)",
                        }}>
                          {task.status === "done" ? "Feita" : PRIO_LABEL[task.priority]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile FAB */}
      <button
        onClick={() => { setSelectedTask(null); setIsFormOpen(true); }}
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

      {isFormOpen && (
        <TaskForm
          task={selectedTask}
          onClose={() => { setIsFormOpen(false); setSelectedTask(null); }}
          defaultDueDate={!selectedTask ? defaultDueDate : undefined}
        />
      )}
    </>
  );
}
