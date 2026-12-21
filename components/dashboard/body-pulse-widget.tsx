"use client";

import { Droplets, Zap, UtensilsCrossed, Flame } from "lucide-react";
import { clsx } from "clsx";
import {
  useBodyLog,
  useIncrementWater,
  useDecrementWater,
  useToggleElectrolytes,
  useToggleMealWindow,
  useSetEnergyLevel,
} from "@/hooks/use-body-logs";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

const ENERGY_LABEL: Record<number, string> = { 1: "Baixa", 2: "Razoável", 3: "Normal", 4: "Boa", 5: "Alta" };
const ENERGY_COLOR: Record<number, string> = { 1: "#9B3A3A", 2: "#B8860B", 3: "#2E4475", 4: "#4A7C59", 5: "#6BBF8E" };

const WATER_GOAL = 8;

export function BodyPulseWidget() {
  const { data: log, isLoading } = useBodyLog();
  const incrementWater = useIncrementWater();
  const decrementWater = useDecrementWater();
  const toggleElectrolytes = useToggleElectrolytes();
  const toggleMealWindow = useToggleMealWindow();
  const setEnergy = useSetEnergyLevel();

  const cups = log?.water_cups ?? 0;
  const isMealClosed = !!log?.meal_window_closed_at;
  const electrolytes = log?.electrolytes_done ?? false;
  const energy = log?.energy_level ?? null;

  if (isLoading) {
    return (
      <div
        className="rounded-2xl p-5 animate-pulse"
        style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.97), rgba(251,248,240,0.95))", border: "1px solid #EDE2C8" }}
      >
        <div className="h-4 w-32 rounded-full bg-parchment-300/60 mb-4" />
        <div className="h-16 rounded-xl bg-parchment-300/40" />
      </div>
    );
  }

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
        style={{ borderBottom: "1px solid rgba(237,226,200,0.7)", background: "linear-gradient(135deg, rgba(168,196,232,0.05), rgba(168,196,232,0.02))" }}
      >
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(168,196,232,0.15)" }}>
          <Droplets size={14} color="#2E4475" />
        </div>
        <span className="font-ui text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(46,68,117,0.7)" }}>
          Corpo & Rotina
        </span>
      </div>

      <div className="p-4 space-y-4">

        {/* ─── Hidratação ─────────────────────────── */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-ui text-[10px] uppercase tracking-wider font-semibold" style={{ color: "rgba(46,68,117,0.5)" }}>
              Água
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => decrementWater.mutate()}
                disabled={cups === 0}
                className="w-5 h-5 rounded flex items-center justify-center font-bold disabled:opacity-20 transition-opacity"
                style={{ background: "rgba(46,68,117,0.08)", color: "#2E4475", fontSize: "14px" }}
              >
                −
              </button>
              <span className="font-philosophical text-base font-light" style={{ color: "#2E4475" }}>
                {cups}/{WATER_GOAL}
              </span>
              <button
                onClick={() => incrementWater.mutate()}
                disabled={cups >= 12}
                className="w-5 h-5 rounded flex items-center justify-center font-bold disabled:opacity-20 transition-opacity"
                style={{ background: "rgba(46,68,117,0.08)", color: "#2E4475", fontSize: "14px" }}
              >
                +
              </button>
            </div>
          </div>
          {/* Copos visuais */}
          <div className="flex gap-1 flex-wrap">
            {Array.from({ length: WATER_GOAL }).map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  if (i < cups) decrementWater.mutate();
                  else incrementWater.mutate();
                }}
                className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                style={{
                  background: i < cups
                    ? "linear-gradient(135deg, rgba(46,68,117,0.6), rgba(59,96,144,0.5))"
                    : "rgba(46,68,117,0.08)",
                  border: `1px solid ${i < cups ? "rgba(46,68,117,0.3)" : "rgba(46,68,117,0.1)"}`,
                }}
              >
                <Droplets size={12} color={i < cups ? "#A8C4E8" : "rgba(46,68,117,0.25)"} />
              </button>
            ))}
            {cups > WATER_GOAL && (
              <span className="font-philosophical text-xs" style={{ color: "rgba(46,68,117,0.5)" }}>+{cups - WATER_GOAL}</span>
            )}
          </div>
        </div>

        {/* ─── Electrólitos + Janela alimentar ────── */}
        <div className="flex gap-2">
          <button
            onClick={() => toggleElectrolytes.mutate()}
            className={clsx(
              "flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all font-ui text-xs font-semibold"
            )}
            style={{
              background: electrolytes ? "rgba(74,124,89,0.1)" : "rgba(46,68,117,0.05)",
              border: `1px solid ${electrolytes ? "rgba(74,124,89,0.3)" : "rgba(46,68,117,0.12)"}`,
              color: electrolytes ? "#4A7C59" : "rgba(46,68,117,0.5)",
            }}
          >
            <Zap size={12} />
            Eletrólitos
          </button>

          <button
            onClick={() => toggleMealWindow.mutate()}
            className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all font-ui text-xs font-semibold"
            style={{
              background: isMealClosed ? "rgba(155,58,58,0.08)" : "rgba(184,134,11,0.05)",
              border: `1px solid ${isMealClosed ? "rgba(155,58,58,0.25)" : "rgba(184,134,11,0.15)"}`,
              color: isMealClosed ? "#9B3A3A" : "rgba(184,134,11,0.7)",
            }}
          >
            <UtensilsCrossed size={12} />
            {isMealClosed ? (
              <span>
                Fechada
                {log?.meal_window_closed_at && (
                  <span className="ml-1 font-normal text-[9px]">
                    {format(parseISO(log.meal_window_closed_at), "HH:mm")}
                  </span>
                )}
              </span>
            ) : "Janela aberta"}
          </button>
        </div>

        {/* ─── Energia ──────────────────────────── */}
        <div>
          <span className="font-ui text-[10px] uppercase tracking-wider font-semibold block mb-2" style={{ color: "rgba(46,68,117,0.5)" }}>
            Energia {energy && <span style={{ color: ENERGY_COLOR[energy] }}>— {ENERGY_LABEL[energy]}</span>}
          </span>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map(level => (
              <button
                key={level}
                onClick={() => setEnergy.mutate(level)}
                className="flex-1 h-6 rounded-lg transition-all"
                style={{
                  background: energy !== null && level <= energy
                    ? ENERGY_COLOR[level]
                    : "rgba(46,68,117,0.08)",
                  border: `1px solid ${energy !== null && level <= energy ? `${ENERGY_COLOR[level]}50` : "rgba(46,68,117,0.1)"}`,
                  opacity: energy !== null && level <= energy ? 1 : 0.4,
                }}
              />
            ))}
          </div>
        </div>

        {/* Workout do dia — placeholder */}
        <div
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
          style={{ background: "rgba(155,58,58,0.04)", border: "1px solid rgba(155,58,58,0.1)" }}
        >
          <Flame size={14} color="rgba(155,58,58,0.4)" />
          <div>
            <p className="font-ui text-[10px] uppercase tracking-wider font-semibold" style={{ color: "rgba(155,58,58,0.5)" }}>
              Treino
            </p>
            <p className="font-body text-xs italic" style={{ color: "rgba(155,58,58,0.4)" }}>
              Configure em Corpo & Rotina
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
