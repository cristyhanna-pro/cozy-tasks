"use client";

import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Star } from "lucide-react";
import { BonsaiTree } from "@/components/dashboard/BonsaiTree";
import { useTasks, useUpdateTask, useCreateTask } from "@/hooks/use-tasks";
import { CATEGORY_ORDER } from "@/lib/validations/task";
import { useUser } from "@/hooks/use-user";
import { caredWeek, todayProgress } from "@/utils/metrics";
import type { Task } from "@/types/database.types";
import { BuySoonWidget } from "@/components/dashboard/buy-soon-widget";
import { CardCredit } from "@/components/mural/card-credit";
import { GoalsCard } from "@/components/goals/goals-card";
import { NextCardTeaser } from "@/components/mural/next-card-teaser";
import { useMuralCards } from "@/hooks/use-mural";

const QUOTES = [
  { text: "A execução separa os visionários dos realizadores.", script: "Anon." },
  { text: "Disciplina é a ponte entre metas e realizações.", script: "Jim Rohn" },
  { text: "O começo é a parte mais importante de qualquer trabalho.", script: "Platão" },
  { text: "Feito é melhor que perfeito.", script: "Sheryl Sandberg" },
  { text: "Uma tarefa de cada vez. Foco total.", script: "Cozy Tasks" },
  { text: "Ordem é a primeira lei do paraíso.", script: "Alexander Pope" },
  { text: "A inteligência é a capacidade de adaptar-se.", script: "Stephen Hawking" },
];

const PRIORITY_DOT: Record<string, string> = {
  urgent: "#C94040",
  high:   "#E07B3A",
  medium: "#E6B84E",
  low:    "#2B5C85",
};

function greeting(name: string) {
  const h = new Date().getHours();
  const p = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  return `${p}, ${name.split(" ")[0]}`;
}

function getReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("cozy_reduced_motion") === "true";
}

export function DashboardView() {
  const { data: tasks = [], isLoading } = useTasks();
  const { user } = useUser();
  const updateTask  = useUpdateTask();
  const createTask  = useCreateTask();

  const displayName = user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? "você";
  const today       = new Date();
  const dateLabel   = format(today, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR }).toUpperCase();
  const quote       = QUOTES[today.getDate() % QUOTES.length];

  // Captura rápida
  const [captureText,     setCaptureText]     = useState("");
  const [capturePriority, setCapturePriority] = useState<"low" | "high">("low");
  const captureRef = useRef<HTMLInputElement>(null);

  // Animação Tinta Viva
  const [completingIds, setCompletingIds] = useState<Set<string>>(new Set());
  const [pulseTs,       setPulseTs]       = useState<number>(0);

  // Configurações
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    setReducedMotion(getReducedMotion());
  }, []);

  // Progresso justo do dia + semana com folga
  const progress = useMemo(() => todayProgress(tasks), [tasks]);
  const week     = useMemo(() => caredWeek(tasks), [tasks]);

  // Fundo do hero: a última carta revelada
  const { data: mural } = useMuralCards();
  const heroUrl = mural?.cards[0]?.photo.url ?? "https://picsum.photos/seed/cozy-mountain/1200/500";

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

  // Pendentes agrupadas por categoria
  const pendingByCategory = useMemo(() => {
    const pending = tasks.filter(t => t.status !== "done" && t.status !== "cancelled");
    return CATEGORY_ORDER.map(({ key, label }) => ({
      key,
      label,
      tasks: pending
        .filter(t => (t.category ?? "outros") === key)
        .sort((a, b) => {
          const po: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
          return (po[a.priority] ?? 2) - (po[b.priority] ?? 2);
        }),
    }));
  }, [tasks]);

  // Toggle conclusão com animação Tinta Viva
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
      setPulseTs(Date.now());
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

  const visibleSections = pendingByCategory.filter(s => s.tasks.length > 0);

  // Captura rápida
  async function handleCapture(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    const title = captureText.trim();
    if (!title) return;
    await createTask.mutateAsync({
      values: {
        title,
        status: "todo",
        priority: capturePriority === "high" ? "high" : "low",
        due_date: format(today, "yyyy-MM-dd"),
        category: "outros",
      },
    });
    setCaptureText("");
    setCapturePriority("low");
    captureRef.current?.focus();
  }

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "transparent" }}>

      {/* ── HEADER CREME ───────────────────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto w-full px-6 pt-8 pb-0">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-start justify-between"
        >
          {/* Texto */}
          <div className="flex-1 min-w-0 pb-6">
            {/* Saudação Display */}
            <h1 style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "clamp(2.8rem, 7vw, 4.5rem)",
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              lineHeight: 0.92,
              color: "var(--ink)",
            }}>
              {greeting(displayName)}
            </h1>

            {/* Citação script */}
            <p style={{
              fontFamily: "var(--font-script)",
              fontSize: "1.1rem",
              color: "var(--ink-2)",
              marginTop: "4px",
              lineHeight: 1.3,
            }}>
              &ldquo;{quote.text}&rdquo;
            </p>
            <p style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--ink-3)",
              marginTop: "4px",
            }}>
              — {quote.script}
            </p>
          </div>

          {/* Bonsai animado */}
          <div
            className="shrink-0"
            style={{
              width: "130px",
              height: "158px",
              marginTop: "-10px",
              marginRight: "-8px",
              opacity: 1,
              mixBlendMode: "multiply" as React.CSSProperties["mixBlendMode"],
            }}
            aria-hidden
          >
            <BonsaiTree
              completionRate={progress.freeDay ? 100 : progress.rate}
              pulse={pulseTs}
              reducedMotion={reducedMotion}
            />
          </div>
        </motion.div>
      </div>

      {/* ── ZONA DE SILÊNCIO — papel pergaminho ───────────────────────────── */}
      <div
        className="flex-1 max-w-3xl mx-auto w-full px-6 py-7 space-y-6"
        style={{ background: "transparent" }}
      >

        <GoalsCard />

        {/* ── PRÓXIMA CARTA DO MURAL ─────────────────────────────────────────────── */}
        <div className="animate-appear">
          <NextCardTeaser reducedMotion={reducedMotion} />
        </div>

        {/* ── HERO CARD — foto de paisagem + progresso ───────────────────── */}
        <div className="animate-appear delay-1">
          <div
            className="relative overflow-hidden"
            style={{
              minHeight: "210px",
              borderRadius: "20px",
              backgroundColor: "#1C3A30",
              backgroundImage: [
                "linear-gradient(165deg, rgba(12,20,28,0.82) 0%, rgba(18,32,26,0.55) 45%, rgba(12,20,28,0.88) 100%)",
                `url("${heroUrl}")`,
              ].join(", "),
              backgroundSize: "cover",
              backgroundPosition: "center 40%",
              backgroundRepeat: "no-repeat",
              padding: "24px 24px 20px",
            }}
          >
            {/* Crédito da foto de fundo, no respiro do topo */}
            {mural?.cards[0] && (
              <CardCredit photo={mural.cards[0].photo} className="absolute right-4 top-1 text-[10px] text-white/50" />
            )}

            {/* % fantasma gigante — Panora style */}
            <div aria-hidden style={{
              position: "absolute",
              right: "-16px",
              bottom: "-28px",
              fontFamily: "var(--font-display)",
              fontSize: "clamp(96px, 24vw, 150px)",
              fontWeight: 300,
              letterSpacing: "-0.02em",
              lineHeight: 1,
              color: "rgba(242,236,225,0.07)",
              pointerEvents: "none",
              userSelect: "none",
              textTransform: "uppercase",
            }}>
              {!isLoading && !progress.freeDay ? progress.done : ""}
            </div>

            {/* Top: label + badge de tarefas */}
            <div className="flex items-start justify-between mb-6">
              <div>
                <p style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.28em",
                  textTransform: "uppercase",
                  color: "rgba(242,236,225,0.5)",
                  marginBottom: "10px",
                }}>
                  Hoje
                </p>
                <span style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 300,
                  fontSize: progress.freeDay ? "clamp(2.2rem, 6vw, 3.2rem)" : "clamp(3rem, 8vw, 4.4rem)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  lineHeight: 1,
                  color: !isLoading && progress.rate >= 70 ? "var(--aura-gold)" : "#F2ECE1",
                }}>
                  {isLoading ? "—" : progress.freeDay ? "Dia livre" : progress.done}
                </span>
                {!isLoading && !progress.freeDay && (
                  <span style={{
                    fontFamily: "var(--font-body)",
                    fontSize: "14px",
                    color: "rgba(242,236,225,0.75)",
                    marginLeft: "10px",
                  }}>
                    {progress.done === 1 ? "feita hoje" : "feitas hoje"}
                  </span>
                )}
              </div>

              {/* Badge pill — Shihab style */}
              {!isLoading && !progress.freeDay && (
                <div style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  color: "rgba(242,236,225,0.8)",
                  background: "rgba(242,236,225,0.12)",
                  border: "1px solid rgba(242,236,225,0.22)",
                  padding: "6px 14px",
                  borderRadius: "100px",
                  letterSpacing: "0.06em",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}>
                  {progress.open === 0 ? "tudo feito" : `faltam ${progress.open}`}
                </div>
              )}
            </div>

            {/* Barra de progresso */}
            <div style={{
              height: "2px",
              background: "rgba(242,236,225,0.15)",
              marginBottom: "16px",
              overflow: "hidden",
              borderRadius: "2px",
            }}>
              <div style={{
                height: "100%",
                width: isLoading ? "0%" : progress.freeDay ? "100%" : `${progress.rate}%`,
                background: progress.freeDay || progress.rate >= 70 ? "var(--aura-gold)" : "rgba(242,236,225,0.65)",
                transition: "width 1.2s var(--ease-out-expo)",
                borderRadius: "2px",
              }} />
            </div>

            {/* Semana: dias cuidados, folgas e hoje */}
            <div className="flex items-center justify-between mb-4" aria-hidden>
              {week.days.map(d => (
                <div key={d.date} className="flex flex-col items-center gap-1" style={{ flex: 1 }}>
                  <span style={{
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "10px",
                    background: d.state === "cared" ? "var(--aura-gold)" : "transparent",
                    border: d.state === "cared"
                      ? "none"
                      : d.state === "today"
                        ? "1.5px dashed rgba(242,236,225,0.7)"
                        : "1px solid rgba(242,236,225,0.25)",
                  }}>
                    {d.state === "rest" ? "🍃" : ""}
                  </span>
                  <span style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "9px",
                    textTransform: "uppercase",
                    color: "rgba(242,236,225,0.5)",
                  }}>
                    {format(parseISO(d.date), "EEEEE", { locale: ptBR })}
                  </span>
                </div>
              ))}
            </div>

            {/* Rodapé: streak + acento script */}
            <div className="flex items-end justify-between gap-4">
              <span style={{
                fontFamily: "var(--font-body)",
                fontSize: "13px",
                color: "rgba(242,236,225,0.8)",
              }}>
                {!isLoading && `${week.cared} de 7 dias cuidados`}
              </span>
              <p style={{
                fontFamily: "var(--font-script)",
                fontSize: "1.15rem",
                color: "rgba(242,236,225,0.6)",
                textAlign: "right",
                flexShrink: 0,
              }}>
                {progress.freeDay
                  ? "Descansar também é cuidar."
                  : progress.open === 0
                    ? "Dia fechado. Que bom!"
                    : progress.done > 0 ? "Você já começou." : "Uma coisa de cada vez."}
              </p>
            </div>
          </div>
        </div>

        {/* Captura em 1 linha */}
        <div
          className="flex items-center gap-3 animate-appear delay-2"
          style={{ borderBottom: "1px solid var(--hairline-paper)", paddingBottom: "10px" }}
        >
          {/* Estrela de prioridade */}
          <button
            onClick={() => setCapturePriority(p => p === "low" ? "high" : "low")}
            className="shrink-0 transition-opacity hover:opacity-70"
            aria-label="Prioridade alta"
            title={capturePriority === "high" ? "Alta prioridade" : "Prioridade normal"}
          >
            <Star
              size={16}
              fill={capturePriority === "high" ? "var(--ink)" : "none"}
              style={{ color: "var(--ink-3)" }}
            />
          </button>

          <input
            ref={captureRef}
            value={captureText}
            onChange={e => setCaptureText(e.target.value)}
            onKeyDown={handleCapture}
            placeholder="+ Adicionar tarefa para hoje..."
            className="flex-1 outline-none bg-transparent"
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "14px",
              color: "var(--ink)",
              border: "none",
            }}
          />

          {captureText.trim() && (
            <button
              onClick={() =>
                handleCapture({ key: "Enter" } as React.KeyboardEvent<HTMLInputElement>)
              }
              className="shrink-0 transition-opacity hover:opacity-70"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "var(--ink-3)",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "2px 0",
              }}
            >
              Enter ↵
            </button>
          )}
        </div>

        {/* ── 5 SEÇÕES POR CATEGORIA ───────────────────────────────────────── */}
        <div className="space-y-6">
          {!isLoading && visibleSections.length === 0 && (
            <p style={{
              fontFamily: "var(--font-script)",
              fontSize: "1.1rem",
              color: "var(--ink-3)",
              textAlign: "center",
              padding: "8px 0",
            }}>
              Tudo em dia.
            </p>
          )}
          {(isLoading ? pendingByCategory.slice(0, 1) : visibleSections).map(({ key, label, tasks: catTasks }, sectionIdx) => (
            <section key={key} className="space-y-1">
              {/* Header da seção */}
              <div
                className="flex items-center gap-3 mb-3"
                style={{ paddingBottom: "6px", borderBottom: "1px solid var(--hairline-paper)" }}
              >
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.26em",
                  textTransform: "uppercase",
                  color: "var(--ink-3)",
                }}>
                  {label}
                </span>
                {!isLoading && catTasks.length > 0 && (
                  <span style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "9px",
                    color: "var(--ink-3)",
                  }}>
                    {catTasks.length}
                  </span>
                )}
              </div>

              {/* Loading skeleton */}
              {isLoading && sectionIdx === 0 && (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-10 animate-shimmer" style={{ border: "1px solid var(--border)" }} />
                  ))}
                </div>
              )}

              {/* Task cards */}
              <AnimatePresence mode="popLayout">
                {!isLoading && catTasks.map(task => {
                  const isCompleting = completingIds.has(task.id);
                  const isDone       = task.status === "done";

                  return (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20, transition: { duration: 0.2 } }}
                    >
                      <div
                        className="flex items-center gap-3 group"
                        style={{
                          padding: "12px 16px",
                          background: isDone ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.72)",
                          borderRadius: "14px",
                          marginBottom: "8px",
                          borderLeft: `3px solid ${PRIORITY_DOT[task.priority]}`,
                          cursor: "pointer",
                          transition: "background 0.15s ease",
                        }}
                        onClick={() => handleToggle(task)}
                      >
                        {/* Checkbox circular */}
                        <div
                          className="shrink-0 flex items-center justify-center transition-all"
                          style={{
                            width: "18px",
                            height: "18px",
                            borderRadius: "50%",
                            border: `1.5px solid ${isDone || isCompleting ? "var(--accent)" : "rgba(30,35,40,0.3)"}`,
                            background: isDone || isCompleting ? "var(--accent)" : "transparent",
                            flexShrink: 0,
                          }}
                        >
                          {(isDone || isCompleting) && (
                            <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                              <path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </div>

                        {/* Título */}
                        <span
                          className="flex-1 relative overflow-hidden"
                          style={{
                            fontFamily: "var(--font-body)",
                            fontSize: "14px",
                            color: isDone ? "var(--ink-3)" : "var(--ink)",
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
                        </span>

                        {/* Priority tag */}
                        {(task.priority === "urgent" || task.priority === "high") && (
                          <span style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: "9px",
                            letterSpacing: "0.12em",
                            textTransform: "uppercase",
                            color: task.priority === "urgent" ? "#C94040" : "#E07B3A",
                            background: task.priority === "urgent" ? "rgba(201,64,64,0.08)" : "rgba(224,123,58,0.1)",
                            padding: "2px 8px",
                            borderRadius: "100px",
                            flexShrink: 0,
                          }}>
                            {task.priority === "urgent" ? "Urgente" : "Alta"}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </section>
          ))}
        </div>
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
              background: "var(--ink)",
              color: "#F2ECE1",
              borderRadius: "100px",
              padding: "10px 12px 10px 18px",
              fontFamily: "var(--font-body)",
              fontSize: "14px",
              boxShadow: "0 8px 24px rgba(10,15,28,0.2)",
            }}
          >
            <span>Concluída</span>
            <button
              onClick={handleUndo}
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "14px",
                fontWeight: 600,
                color: "var(--aura-gold)",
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

