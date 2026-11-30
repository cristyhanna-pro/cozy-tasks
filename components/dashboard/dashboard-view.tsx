"use client";

import { useMemo, useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, isToday, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Star, Plus } from "lucide-react";
import { useTasks, useUpdateTask, useCreateTask } from "@/hooks/use-tasks";
import { useUser } from "@/hooks/use-user";
import { NeuralAstrolabe } from "@/components/NeuralAstrolabe";
import { computeMetrics } from "@/utils/metrics";
import type { Task } from "@/types/database.types";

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
  urgent: "#9B3A3A",
  high:   "#687886",
  medium: "#B45309",
  low:    "rgba(30,35,40,0.3)",
};

function greeting(name: string) {
  const h = new Date().getHours();
  const p = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  return `${p}, ${name.split(" ")[0]}`;
}

function getConsistencyGoal(): number {
  if (typeof window === "undefined") return 70;
  return parseInt(localStorage.getItem("cozy_consistency_goal") ?? "70");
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
  const [consistencyGoal, setConsistencyGoal] = useState(70);
  const [reducedMotion,   setReducedMotion]   = useState(false);
  useEffect(() => {
    setConsistencyGoal(getConsistencyGoal());
    setReducedMotion(getReducedMotion());
  }, []);

  // Métricas
  const metrics = useMemo(
    () => computeMetrics(tasks, consistencyGoal),
    [tasks, consistencyGoal]
  );

  // Tarefas de hoje
  const todayTasks = useMemo(() =>
    tasks
      .filter(t => t.due_date && isToday(parseISO(t.due_date)) && t.status !== "cancelled")
      .sort((a, b) => {
        const po: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
        return (po[a.priority] ?? 2) - (po[b.priority] ?? 2);
      }),
  [tasks]);

  // Toggle conclusão com animação Tinta Viva
  const handleToggle = useCallback((task: Task) => {
    if (task.status === "done") {
      updateTask.mutate({ id: task.id, data: { status: "todo" } });
      return;
    }
    setCompletingIds(s => new Set([...s, task.id]));
    setTimeout(() => {
      updateTask.mutate({ id: task.id, data: { status: "done" } });
      setPulseTs(Date.now());
    }, 400);
    setTimeout(() => {
      setCompletingIds(s => { const n = new Set(s); n.delete(task.id); return n; });
    }, 600);
  }, [updateTask]);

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
      },
    });
    setCaptureText("");
    setCapturePriority("low");
    captureRef.current?.focus();
  }

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "transparent" }}>

      {/* ── BANNER ARDÓSIA ────────────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden"
        style={{ background: "var(--bg-slate-gradient)" }}
      >
        <div className="relative z-10 max-w-3xl mx-auto px-6 pt-7 pb-0">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex items-start justify-between gap-4"
          >
            {/* Texto do banner */}
            <div className="flex-1 min-w-0 pb-7">

              {/* FIG. 01 */}
              <p style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.3em",
                textTransform: "uppercase",
                color: "rgba(242, 236, 225, 0.35)",
                marginBottom: "10px",
              }}>
                FIG. 01 — {dateLabel}
              </p>

              {/* Saudação Display */}
              <div className="relative">
                <h1 style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 300,
                  fontSize: "clamp(2.8rem, 5.5vw, 4.5rem)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  lineHeight: 0.92,
                  color: "#F2ECE1",
                }}>
                  {greeting(displayName)}
                </h1>
                {/* Citação em script sobrepondo a base */}
                <p style={{
                  fontFamily: "var(--font-script)",
                  fontSize: "clamp(1rem, 2vw, 1.3rem)",
                  color: "rgba(242, 236, 225, 0.55)",
                  marginTop: "-6px",
                  lineHeight: 1.3,
                  position: "relative",
                  zIndex: 10,
                }}>
                  &ldquo;{quote.text}&rdquo;
                </p>
                <p style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "9px",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "rgba(242, 236, 225, 0.25)",
                  marginTop: "4px",
                }}>
                  — {quote.script}
                </p>
              </div>
            </div>

            {/* NeuralAstrolabe — desktop */}
            <div className="hidden md:block shrink-0 animate-float" style={{ marginTop: "-8px", marginRight: "-20px" }}>
              <NeuralAstrolabe
                completionRate={metrics.dailyRate}
                pulseTrigger={pulseTs || undefined}
                reducedMotion={reducedMotion}
                width={240}
                height={180}
              />
            </div>
          </motion.div>

          {/* NeuralAstrolabe — mobile (compacto acima das métricas) */}
          <div className="md:hidden flex justify-center mb-2 animate-float">
            <NeuralAstrolabe
              completionRate={metrics.dailyRate}
              pulseTrigger={pulseTs || undefined}
              reducedMotion={reducedMotion}
              width={160}
              height={110}
            />
          </div>

          {/* ── Faixa de 3 Métricas ─────────────────────────────────── */}
          <div
            className="grid grid-cols-3 animate-appear delay-1"
            style={{ borderTop: "1px solid rgba(242, 236, 225, 0.14)" }}
          >
            {/* Índice do Dia */}
            <MetricCell>
              <span style={{
                fontFamily: "var(--font-display)",
                fontWeight: 300,
                fontSize: "2.2rem",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                lineHeight: 1,
                color: "#F2ECE1",
              }}>
                {isLoading ? "—" : `${metrics.dailyRate}%`}
              </span>
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "rgba(242, 236, 225, 0.4)",
                marginTop: "3px",
              }}>
                {isLoading ? "carregando" : metrics.dailyState}
              </span>
            </MetricCell>

            {/* Ritmo 7 Dias */}
            <MetricCell separator>
              <div className="flex items-end gap-1 mb-1">
                {metrics.last7Days.map((d, i) => {
                  const h = Math.max(2, Math.round((d.rate / 100) * 28));
                  return (
                    <div
                      key={i}
                      style={{
                        width: "5px",
                        height: `${h}px`,
                        background: d.rate > 0 ? "rgba(242,236,225,0.65)" : "rgba(242,236,225,0.12)",
                        alignSelf: "flex-end",
                      }}
                    />
                  );
                })}
              </div>
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "rgba(242, 236, 225, 0.4)",
              }}>
                {isLoading ? "—" : `${metrics.weeklyAvg}% média`}
                {!isLoading && metrics.weeklyDelta !== 0 && (
                  <> · {metrics.weeklyDelta > 0 ? "+" : ""}{metrics.weeklyDelta}% vs. sem. ant.</>
                )}
              </span>
            </MetricCell>

            {/* Sequência */}
            <MetricCell separator>
              <span style={{
                fontFamily: "var(--font-display)",
                fontWeight: 300,
                fontSize: "2.2rem",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                lineHeight: 1,
                color: metrics.currentStreak > 0 ? "var(--aura-gold)" : "#F2ECE1",
              }}>
                {isLoading ? "—" : `${String(metrics.currentStreak).padStart(2, "0")}`}
              </span>
              <span style={{
                fontFamily: "var(--font-mono)",
                fontSize: "9px",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "rgba(242, 236, 225, 0.4)",
                marginTop: "3px",
              }}>
                {`Dias (≥${consistencyGoal}%)`}
              </span>
            </MetricCell>
          </div>
        </div>
      </div>

      {/* ── ZONA DE SILÊNCIO — papel pergaminho ───────────────────────────── */}
      <div
        className="flex-1 max-w-3xl mx-auto w-full px-6 py-7 space-y-6"
        style={{ background: "transparent" }}
      >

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

        {/* Seção Hoje */}
        <section className="space-y-1 animate-appear delay-3">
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
              Hoje
            </span>
            <span style={{
              fontFamily: "var(--font-mono)",
              fontSize: "9px",
              color: "var(--ink-3)",
            }}>
              {!isLoading && `${todayTasks.filter(t => t.status === "done").length} / ${todayTasks.length}`}
            </span>
          </div>

          {isLoading && (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div
                  key={i}
                  className="h-10 animate-shimmer"
                  style={{ border: "1px solid var(--border)" }}
                />
              ))}
            </div>
          )}

          {!isLoading && todayTasks.length === 0 && (
            <p style={{
              fontFamily: "var(--font-script)",
              fontSize: "1.1rem",
              color: "var(--ink-3)",
              padding: "16px 0",
            }}>
              Nenhuma tarefa para hoje. Aproveite o dia.
            </p>
          )}

          <AnimatePresence mode="popLayout">
            {!isLoading && todayTasks.map(task => {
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
                    className="flex items-center gap-3 py-2.5 group"
                    style={{
                      borderBottom: "1px solid var(--hairline-paper)",
                      cursor: "pointer",
                    }}
                    onClick={() => handleToggle(task)}
                  >
                    {/* Checkbox quadrado */}
                    <div
                      className="shrink-0 flex items-center justify-center transition-all"
                      style={{
                        width: "14px",
                        height: "14px",
                        border: `1px solid ${isDone || isCompleting ? "var(--accent)" : "var(--ink)"}`,
                        background: isDone || isCompleting ? "var(--accent)" : "transparent",
                        flexShrink: 0,
                      }}
                    >
                      {(isDone || isCompleting) && (
                        <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                          <path d="M1 3L3 5L7 1" stroke="#F2ECE1" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>

                    {/* Ponto de prioridade */}
                    <span
                      style={{
                        width: "6px",
                        height: "6px",
                        background: PRIORITY_DOT[task.priority],
                        display: "inline-block",
                        flexShrink: 0,
                      }}
                    />

                    {/* Título com risco animado */}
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
                      {/* Risco de tinta */}
                      {isCompleting && (
                        <span
                          style={{
                            position: "absolute",
                            top: "50%",
                            left: 0,
                            height: "1px",
                            background: "var(--ink)",
                            animation: "strike 400ms cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards",
                          }}
                        />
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

                    {/* Star se prioritária */}
                    {(task.priority === "urgent" || task.priority === "high") && (
                      <Star size={11} fill="var(--ink-3)" style={{ color: "var(--ink-3)", flexShrink: 0 }} />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </section>

        {/* CTA criação quando vazio */}
        {!isLoading && todayTasks.length === 0 && (
          <button
            onClick={() => captureRef.current?.focus()}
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
            Criar primeira tarefa do dia
          </button>
        )}
      </div>
    </div>
  );
}

function MetricCell({
  children,
  separator,
}: {
  children: React.ReactNode;
  separator?: boolean;
}) {
  return (
    <div
      className="flex flex-col justify-center px-5 py-4"
      style={{
        borderLeft: separator ? "1px solid rgba(242, 236, 225, 0.14)" : "none",
        minHeight: "72px",
      }}
    >
      {children}
    </div>
  );
}
