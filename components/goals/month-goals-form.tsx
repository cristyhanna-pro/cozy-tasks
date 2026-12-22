"use client";

import { useState } from "react";
import { useSetMonthGoals } from "@/hooks/use-goals";

export function MonthGoalsForm({ monthName, initial }: { monthName: string; initial?: string[] }) {
  const [goals, setGoals] = useState(initial ?? ["", "", ""]);
  const save = useSetMonthGoals();

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(goals);
      }}
    >
      <h2 className="font-ui text-base font-semibold">Escolha as metas de {monthName}</h2>
      {goals.map((goal, i) => (
        <input
          key={i}
          aria-label={`Meta ${i + 1}`}
          placeholder={`Meta ${i + 1}`}
          value={goal}
          onChange={(e) => setGoals(goals.map((g, j) => (j === i ? e.target.value : g)))}
          required
          pattern=".*\S.*"
          maxLength={60}
          className="font-ui min-h-11 w-full rounded-lg px-3 text-base"
          style={{ border: "1px solid var(--border)", background: "var(--surface)" }}
        />
      ))}
      {save.error && (
        <p role="alert" className="font-ui text-xs" style={{ color: "#9B3A3A" }}>{save.error.message}</p>
      )}
      <button
        type="submit"
        disabled={save.isPending}
        className="font-ui min-h-11 w-full rounded-lg text-sm font-semibold disabled:opacity-50"
        style={{ background: "var(--blue)", color: "#FFFFFF" }}
      >
        Começar
      </button>
    </form>
  );
}
