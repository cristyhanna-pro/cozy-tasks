"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Trophy } from "lucide-react";
import { useSaveMonthReport } from "@/hooks/use-goals";
import { MONTH_NAMES_PT, TROPHIES } from "@/lib/goals/progress";
import type { GoalMonth } from "@/types/database.types";

const QUESTIONS = [
  { key: "dificil", label: "O que foi mais difícil?" },
  { key: "mudou", label: "O que mudou em você?" },
  { key: "orgulho", label: "Do que você mais se orgulha?" },
  { key: "livre", label: "Escreva livre" },
] as const;

const EMPTY = { dificil: "", mudou: "", orgulho: "", livre: "" };
// Unsent answers by goal_months id: closing (Escape, back, "Fechar") must not lose them.
const drafts = new Map<string, typeof EMPTY>();

/** Mount to open; `onClose` should unmount it. A month with a written report opens read-only. */
export function ReportDialog({ month, onClose }: { month: GoalMonth; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [report, setReport] = useState(() => drafts.get(month.id) ?? EMPTY);
  const save = useSaveMonthReport();
  const osReduced = useReducedMotion();
  const saved = month.report_written_at ? (month.report as Partial<typeof EMPTY> | null) ?? {} : null;

  const index = Number(month.month.slice(5, 7)) - 1;
  const trophy = TROPHIES[index];
  const incomplete = QUESTIONS.some((q) => q.key !== "livre" && !report[q.key].trim());

  // showModal gives focus trap and Esc (which fires onClose) for free.
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // showModal focuses the button at the bottom; a long saved report must open at the top.
    if (dialog) dialog.scrollTop = 0;
  }, []);

  return (
    // No close on backdrop tap: too easy to hit while typing.
    <dialog
      ref={dialogRef}
      aria-labelledby="report-title"
      onClose={onClose}
      className="m-auto max-h-[90dvh] w-[min(100%-2rem,28rem)] overflow-y-auto rounded-[20px] border-0 p-5 backdrop:bg-black/60"
      style={{ background: "var(--surface)", color: "var(--ink)" }}
    >
      <h2 id="report-title" className="font-ui text-base font-semibold" style={{ color: "var(--blue-deep)" }}>
        Relatório de {MONTH_NAMES_PT[index]} {month.month.slice(0, 4)}
      </h2>

      {saved ? (
        <dl className="font-ui mt-3 space-y-3 text-sm">
          {QUESTIONS.map(({ key, label }) =>
            saved[key] ? (
              <div key={key}>
                <dt className="font-semibold">{label}</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words">{saved[key]}</dd>
              </div>
            ) : null,
          )}
        </dl>
      ) : save.isSuccess ? (
        <motion.div
          role="status"
          className="flex flex-col items-center gap-3 py-6"
          // Only rendered after a submit, so localStorage is always available here.
          initial={osReduced || localStorage.getItem("cozy_reduced_motion") === "true" ? false : { scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", bounce: 0.4 }}
        >
          <Trophy size={96} color={trophy.color} aria-hidden />
          <p className="font-ui text-lg font-semibold">Troféu {trophy.name}</p>
        </motion.div>
      ) : (
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate({ month: month.month, report }, { onSuccess: () => drafts.delete(month.id) });
          }}
        >
          {QUESTIONS.map(({ key, label }) => (
            <label key={key} className="font-ui block text-sm">
              {label}
              <textarea
                value={report[key]}
                onChange={(e) => {
                  const next = { ...report, [key]: e.target.value };
                  drafts.set(month.id, next);
                  setReport(next);
                }}
                required={key !== "livre"}
                maxLength={key === "livre" ? 4000 : 2000}
                rows={3}
                className="mt-1 w-full rounded-lg p-3 text-base"
                style={{ border: "1px solid var(--divider)", background: "var(--surface)" }}
              />
            </label>
          ))}
          {save.error && (
            <p role="alert" className="font-ui text-xs" style={{ color: "var(--late)" }}>{save.error.message}</p>
          )}
          <button
            type="submit"
            disabled={incomplete || save.isPending}
            className="font-ui min-h-11 w-full rounded-lg text-sm font-semibold disabled:opacity-50"
            style={{ background: "var(--blue)", color: "#FFFFFF" }}
          >
            {save.isPending ? "Salvando…" : "Enviar relatório"}
          </button>
        </form>
      )}

      <button
        // Remount on success so autoFocus moves focus here after the form is gone.
        key={String(save.isSuccess)}
        type="button"
        autoFocus={save.isSuccess}
        onClick={() => dialogRef.current?.close()}
        className="font-ui mt-2 min-h-11 w-full rounded-lg text-sm"
      >
        Fechar
      </button>
    </dialog>
  );
}
