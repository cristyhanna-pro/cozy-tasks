"use client";

import { useState } from "react";
import { Lock, Trophy } from "lucide-react";
import { ReportDialog } from "@/components/goals/report-dialog";
import { useGoals } from "@/hooks/use-goals";
import { MONTH_NAMES_PT, TROPHIES, addDays, medalWeeks, trophyState } from "@/lib/goals/progress";
import { localToday } from "@/lib/stock";
import type { GoalMonth } from "@/types/database.types";

export function AchievementsView() {
  const { data, isLoading, error } = useGoals();
  const [selected, setSelected] = useState<GoalMonth | null>(null);
  const today = localToday();
  const year = today.slice(0, 4);
  const years = [...new Set([year, ...(data?.months ?? []).map((m) => m.month.slice(0, 4))])].sort().reverse();

  // "YYYY-MM" of each medal week's Sunday → count; insertion order keeps newest first.
  const medals = new Map<string, number>();
  for (const monday of medalWeeks(data?.checks ?? []).reverse()) {
    const key = addDays(monday, 6).slice(0, 7);
    medals.set(key, (medals.get(key) ?? 0) + 1);
  }

  return (
    <div className="max-w-3xl mx-auto w-full px-6 pt-8 pb-6 animate-fade-up motion-reduce:animate-none">
      <div className="pb-5" style={{ borderBottom: "1px solid var(--border)" }}>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: "clamp(2.4rem, 5vw, 3.6rem)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          lineHeight: 0.9,
          color: "var(--ink)",
        }}>
          Minhas conquistas
        </h1>
      </div>

      {isLoading && (
        <div role="status" aria-label="Carregando" className="mt-5 h-40 animate-shimmer motion-reduce:animate-none" style={{ borderRadius: "14px" }} />
      )}

      {error && (
        <p role="alert" className="font-ui pt-10 text-center text-sm" style={{ color: "#9B3A3A" }}>
          {error.message}
        </p>
      )}

      {data && (
        <>
          {years.map((shelfYear) => (
            <section key={shelfYear} className="pt-5">
              <h2 className="font-ui text-base font-semibold" style={{ color: "var(--ink)" }}>{shelfYear}</h2>
              <ul aria-label={`Troféus de ${shelfYear}`} className="grid grid-cols-3 gap-3 pt-3 sm:grid-cols-4">
                {TROPHIES.map(({ month, name, color }) => {
                  const key = `${shelfYear}-${String(month).padStart(2, "0")}-01`;
                  const row = data.months.find((m) => m.month === key);
                  const state = row ? trophyState(row, data.checks, today) : "none";
                  const monthName = MONTH_NAMES_PT[month - 1];
                  const label = `Troféu ${name}, ${monthName.toLowerCase()} de ${shelfYear}`;
                  const slot = "font-ui flex h-full min-h-24 w-full flex-col items-center justify-center gap-1 rounded-[14px] p-2 text-center text-xs";

                  return (
                    <li key={month}>
                      {state === "none" ? (
                        <div className={slot} style={{ border: "1px dashed var(--border)", color: "var(--ink-3)" }}>
                          <span aria-hidden>{monthName}</span>
                          <span className="sr-only">{label}, vazio</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelected(row!)}
                          aria-label={`${label}, ${state === "won" ? "ganho" : "aguardando relatório"}`}
                          className={slot}
                          style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--ink)" }}
                        >
                          {state === "won" ? (
                            <>
                              <Trophy size={40} color={color} aria-hidden />
                              {name}
                            </>
                          ) : (
                            <>
                              <span aria-hidden className="relative">
                                <Trophy size={40} color={color} opacity={0.4} />
                                <Lock size={16} className="absolute -bottom-1 -right-1" />
                              </span>
                              {monthName}
                            </>
                          )}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {medals.size === 0 ? (
            <p className="pt-5 text-center" style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--ink-3)" }}>
              Cumpra as 3 metas 7 dias seguidos para ganhar sua primeira medalha.
            </p>
          ) : (
            <ul aria-label="Medalhas por mês" className="font-ui space-y-2 pt-5 text-sm" style={{ color: "var(--ink)" }}>
              {[...medals].map(([key, n]) => (
                <li key={key}>
                  {MONTH_NAMES_PT[Number(key.slice(5)) - 1]}
                  {key.startsWith(year) ? "" : ` ${key.slice(0, 4)}`} · 🏅 {n}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {selected && <ReportDialog month={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
