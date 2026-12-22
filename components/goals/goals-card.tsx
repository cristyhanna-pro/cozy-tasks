"use client";

import { useState } from "react";
import Link from "next/link";
import { MonthGoalsForm } from "@/components/goals/month-goals-form";
import { ReportDialog } from "@/components/goals/report-dialog";
import { useGoals, useToggleGoalCheck } from "@/hooks/use-goals";
import {
  MONTH_NAMES_PT,
  TROPHIES,
  addDays,
  medalWeeks,
  monthKey,
  trophyState,
  weekDots,
  windowPending,
  type DayState,
} from "@/lib/goals/progress";
import { localToday } from "@/lib/stock";
import type { GoalMonth } from "@/types/database.types";

const DOTS: Record<DayState, { label: string; mark: string; style: React.CSSProperties }> = {
  done: { label: "cumprido", mark: "✓", style: { background: "#5A7D35", color: "#fff", border: "2px solid #5A7D35" } },
  failed: { label: "falhou", mark: "×", style: { background: "var(--surface-3)", border: "2px solid var(--surface-3)" } },
  pending: { label: "pendente", mark: "", style: { border: "2px dashed #E6B84E" } },
  today: { label: "hoje", mark: "", style: { border: "2px solid var(--ink)" } },
  future: { label: "futuro", mark: "", style: { border: "2px solid var(--surface-3)" } },
};
const WEEK = ["S", "T", "Q", "Q", "S", "S", "D"];

export function GoalsCard() {
  const { data, error } = useGoals();
  const toggle = useToggleGoalCheck();
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [reportMonth, setReportMonth] = useState<GoalMonth | null>(null);

  if (!data) {
    return error ? (
      <p role="alert" className="font-ui text-xs" style={{ color: "#9B3A3A" }}>{error.message}</p>
    ) : null;
  }

  const { months, checks } = data; // months come newest first
  const today = localToday();
  const monthOf = (day: string) => months.find((m) => m.month === monthKey(day));
  const nameOf = (month: string) => MONTH_NAMES_PT[Number(month.slice(5, 7)) - 1];
  const checksOn = (day: string) => checks.filter((c) => c.day === day);
  const current = monthOf(today);
  const awaiting = months.find((m) => trophyState(m, checks, today) === "awaiting_report");
  const medals = medalWeeks(checks).length;

  const goalRows = (day: string, goals: string[]) => (
    <ul>
      {goals.map((goal, i) => {
        const done = checksOn(day).some((c) => c.goal_index === i);
        return (
          <li key={i}>
            <button
              type="button"
              aria-pressed={done}
              onClick={() => {
                if (!done) navigator.vibrate?.(15);
                toggle.mutate({ day, goalIndex: i, done: !done });
              }}
              className="font-ui flex min-h-11 w-full items-center gap-3 text-left text-sm"
            >
              <span
                aria-hidden
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm"
                style={done ? DOTS.done.style : { border: "2px solid var(--ink-3)" }}
              >
                {done ? "✓" : ""}
              </span>
              <span className="min-w-0 break-words" style={done ? { textDecoration: "line-through" } : undefined}>
                {goal}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <section
      aria-label="Metas do dia"
      className="animate-appear space-y-3 rounded-[20px] p-5"
      style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--ink)" }}
    >
      {awaiting && (
        <button
          type="button"
          onClick={() => setReportMonth(awaiting)}
          className="font-ui min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm font-semibold"
          style={{ background: "#E6B84E", color: "#1A1A1A" }}
        >
          {nameOf(awaiting.month)} perfeito! Escreva seu relatório para receber o Troféu{" "}
          {TROPHIES[Number(awaiting.month.slice(5, 7)) - 1].name}.
        </button>
      )}

      {current ? (
        <div>
          <h2 className="font-ui text-base font-semibold">Metas do dia · {checksOn(today).length}/3</h2>
          {goalRows(today, current.goals)}
        </div>
      ) : (
        <MonthGoalsForm key={monthKey(today)} monthName={nameOf(today)} initial={months[0]?.goals} />
      )}

      {/* A check needs that day's month row (RLS), and each day uses its own month's goals. */}
      {windowPending(checks, today).map((day) => {
        const month = monthOf(day);
        if (!month) return null;
        return (
          <div key={day}>
            <button
              type="button"
              aria-expanded={openDay === day}
              onClick={() => setOpenDay(openDay === day ? null : day)}
              className="font-ui min-h-11 w-full text-left text-sm"
              style={{ color: "var(--ink-2)" }}
            >
              {day === addDays(today, -1) ? "Ontem" : "Anteontem"}: {checksOn(day).length}/3 · anotar
            </button>
            {openDay === day && goalRows(day, month.goals)}
          </div>
        );
      })}

      {toggle.error && (
        <p role="alert" className="font-ui text-xs" style={{ color: "#9B3A3A" }}>{toggle.error.message}</p>
      )}

      {current && (
        <>
          <ul aria-label="Semana" className="flex justify-between">
            {weekDots(checks, today).map(({ date, state }, i) => (
              <li key={date} className="font-ui flex flex-col items-center gap-1 text-xs">
                <span aria-hidden>{WEEK[i]}</span>
                <span
                  aria-hidden
                  className="flex h-6 w-6 items-center justify-center rounded-full"
                  style={DOTS[state].style}
                >
                  {DOTS[state].mark}
                </span>
                <span className="sr-only">
                  {date.slice(8)}/{date.slice(5, 7)}: {DOTS[state].label}
                </span>
              </li>
            ))}
          </ul>
          <div className="font-ui flex items-center justify-between text-sm">
            <span>🏅 {medals} medalhas</span>
            <Link href="/conquistas" className="flex min-h-11 items-center underline">
              Ver conquistas
            </Link>
          </div>
        </>
      )}

      {/* Outside the strip: saving removes the strip, and the trophy must stay on screen. */}
      {reportMonth && <ReportDialog month={reportMonth} onClose={() => setReportMonth(null)} />}
    </section>
  );
}
