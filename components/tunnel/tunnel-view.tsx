"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, Check, Volume2, VolumeX, ChevronLeft, Zap } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { completeTask } from "@/actions/tasks";
import { useQueryClient } from "@tanstack/react-query";
import type { Task } from "@/types/database.types";
import { localToday } from "@/lib/stock";
import { useRevealStore } from "@/lib/mural/reveal-store";

const POMODORO_SECONDS = 25 * 60;

type SoundType = "none" | "brown" | "rain";

function useBrownNoise(active: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{ source: AudioBufferSourceNode; gain: GainNode } | null>(null);

  const start = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0.4;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    nodesRef.current = { source, gain };
  }, []);

  const stop = useCallback(() => {
    nodesRef.current?.source.stop();
    nodesRef.current = null;
  }, []);

  useEffect(() => {
    if (active) start();
    else stop();
    return () => stop();
  }, [active, start, stop]);
}

function useRainNoise(active: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<AudioBufferSourceNode | null>(null);

  const start = useCallback(() => {
    if (!ctxRef.current) ctxRef.current = new AudioContext();
    const ctx = ctxRef.current;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1200;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    nodesRef.current = source;
  }, []);

  const stop = useCallback(() => {
    nodesRef.current?.stop();
    nodesRef.current = null;
  }, []);

  useEffect(() => {
    if (active) start();
    else stop();
    return () => stop();
  }, [active, start, stop]);
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

interface TunnelViewProps {
  task: Task;
  focusItemId?: string;
}

export function TunnelView({ task, focusItemId }: TunnelViewProps) {
  const router = useRouter();
  const qc = useQueryClient();

  const [seconds, setSeconds] = useState(POMODORO_SECONDS);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sound, setSound] = useState<SoundType>("none");
  const [completing, setCompleting] = useState(false);

  useBrownNoise(sound === "brown");
  useRainNoise(sound === "rain");

  // Countdown
  useEffect(() => {
    if (!running || finished) return;
    const id = setInterval(() => {
      setSeconds(s => {
        if (s <= 1) {
          clearInterval(id);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, finished]);

  const progress = 1 - seconds / POMODORO_SECONDS;

  const circumference = 2 * Math.PI * 110;

  async function handleComplete() {
    setCompleting(true);
    const res = await completeTask(task.id, localToday());
    if ("cards" in res && res.cards?.length) {
      useRevealStore.getState().push(res.cards);
      qc.invalidateQueries({ queryKey: ["mural"] });
    }
    qc.invalidateQueries({ queryKey: ["tasks"] });
    qc.invalidateQueries({ queryKey: ["daily_focus"] });
    router.push("/");
  }

  function cycleSound() {
    setSound(s => s === "none" ? "brown" : s === "brown" ? "rain" : "none");
  }

  const SOUND_LABELS: Record<SoundType, string> = {
    none: "Sem som",
    brown: "Ruído marrom",
    rain: "Chuva",
  };

  const PRIORITY_COLOR: Record<string, string> = {
    urgent: "#E07070",
    high: "#A8C4E8",
    medium: "#D4A843",
    low: "#6BBF8E",
  };
  const pColor = PRIORITY_COLOR[task.priority] ?? "#A8C4E8";

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center"
      style={{
        background: "linear-gradient(150deg, #0A0F1C 0%, #131D33 50%, #1E2D50 100%)",
      }}
    >
      {/* Textura */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='0.9'/%3E%3C/svg%3E")`,
          backgroundSize: "250px 250px",
        }}
      />

      {/* Círculo decorativo */}
      <div
        className="absolute -right-40 -top-40 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${pColor}15 0%, transparent 70%)` }}
      />
      <div
        className="absolute -left-40 -bottom-40 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(46,68,117,0.2) 0%, transparent 70%)" }}
      />

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-4">
        <Link href="/">
          <button className="flex items-center gap-2 font-ui text-xs transition-opacity opacity-40 hover:opacity-70" style={{ color: "#A8C4E8" }}>
            <ChevronLeft size={16} />
            Voltar
          </button>
        </Link>
        <div className="flex items-center gap-2">
          <Zap size={12} color="rgba(168,196,232,0.5)" />
          <span className="font-ui text-[10px] uppercase tracking-[0.2em]" style={{ color: "rgba(168,196,232,0.4)" }}>
            Modo Túnel
          </span>
        </div>
        <button
          onClick={cycleSound}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-ui text-[10px] font-semibold transition-all"
          style={{
            background: sound !== "none" ? "rgba(168,196,232,0.12)" : "rgba(168,196,232,0.06)",
            border: "1px solid rgba(168,196,232,0.15)",
            color: sound !== "none" ? "#A8C4E8" : "rgba(168,196,232,0.4)",
          }}
        >
          {sound !== "none" ? <Volume2 size={12} /> : <VolumeX size={12} />}
          {SOUND_LABELS[sound]}
        </button>
      </div>

      {/* Título da tarefa */}
      <div className="relative z-10 text-center px-8 mb-10 max-w-2xl">
        <p className="font-ui text-[10px] uppercase tracking-[0.25em] mb-3" style={{ color: "rgba(168,196,232,0.4)" }}>
          Tarefa em foco
        </p>
        <h1
          className="font-philosophical font-light leading-tight"
          style={{ fontSize: "clamp(1.8rem, 4vw, 3rem)", color: "#F5EFE0" }}
        >
          {task.title}
        </h1>
        {task.description && (
          <p className="font-body text-sm mt-3 leading-relaxed" style={{ color: "rgba(245,239,224,0.4)" }}>
            {task.description}
          </p>
        )}
        <div className="flex items-center justify-center gap-2 mt-4">
          <span
            className="font-ui text-[10px] uppercase tracking-wider px-3 py-1 rounded-full"
            style={{ background: `${pColor}18`, color: pColor, border: `1px solid ${pColor}30` }}
          >
            {task.priority}
          </span>
        </div>
      </div>

      {/* Timer circular */}
      <div className="relative flex items-center justify-center mb-10">
        <svg width="264" height="264" viewBox="0 0 264 264">
          {/* Track */}
          <circle cx="132" cy="132" r="110" fill="none" stroke="rgba(168,196,232,0.08)" strokeWidth="6" />
          {/* Progress */}
          <circle
            cx="132" cy="132" r="110"
            fill="none"
            stroke={finished ? "#6BBF8E" : pColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            transform="rotate(-90 132 132)"
            style={{ transition: "stroke-dashoffset 0.5s ease, stroke 0.5s ease" }}
          />
        </svg>

        <div className="absolute text-center">
          <span
            className="font-philosophical font-light tabular-nums"
            style={{ fontSize: "3.5rem", color: finished ? "#6BBF8E" : "#F5EFE0", letterSpacing: "-0.02em" }}
          >
            {finished ? "✓" : formatTime(seconds)}
          </span>
          {!finished && (
            <p className="font-ui text-[10px] uppercase tracking-widest mt-1" style={{ color: "rgba(168,196,232,0.4)" }}>
              Pomodoro
            </p>
          )}
        </div>
      </div>

      {/* Controles */}
      <div className="relative z-10 flex items-center gap-4">
        {!finished ? (
          <>
            {/* Play / Pause */}
            <button
              onClick={() => setRunning(r => !r)}
              className="flex items-center justify-center w-14 h-14 rounded-full transition-all"
              style={{
                background: running
                  ? "rgba(168,196,232,0.12)"
                  : `linear-gradient(135deg, ${pColor}50, ${pColor}30)`,
                border: `2px solid ${running ? "rgba(168,196,232,0.25)" : `${pColor}50`}`,
              }}
            >
              {running ? <Pause size={22} color="#A8C4E8" /> : <Play size={22} color={pColor} />}
            </button>

            {/* Reset */}
            <button
              onClick={() => { setRunning(false); setSeconds(POMODORO_SECONDS); }}
              className="flex items-center justify-center w-10 h-10 rounded-full transition-all opacity-40 hover:opacity-70"
              style={{ border: "1px solid rgba(168,196,232,0.2)" }}
            >
              <RotateCcw size={16} color="#A8C4E8" />
            </button>
          </>
        ) : (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <button
              onClick={handleComplete}
              disabled={completing}
              className="flex items-center gap-3 px-8 py-4 rounded-2xl font-ui text-sm font-semibold transition-all disabled:opacity-70"
              style={{ background: "linear-gradient(135deg, #4A7C59, #6BBF8E)", color: "white", boxShadow: "0 4px 20px rgba(74,124,89,0.4)" }}
            >
              <Check size={18} />
              Marcar como concluída
            </button>
          </motion.div>
        )}

        {/* Concluir a qualquer momento */}
        {!finished && (
          <button
            onClick={handleComplete}
            disabled={completing}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-ui text-sm font-semibold transition-all disabled:opacity-70"
            style={{
              background: "rgba(74,124,89,0.1)",
              border: "1px solid rgba(74,124,89,0.3)",
              color: "#6BBF8E",
            }}
          >
            <Check size={15} />
            Concluir
          </button>
        )}
      </div>

      {/* Dica */}
      {!running && seconds === POMODORO_SECONDS && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="absolute bottom-8 font-philosophical text-sm italic"
          style={{ color: "rgba(168,196,232,0.25)" }}
        >
          &ldquo;Foco total. Uma tarefa de cada vez.&rdquo;
        </motion.p>
      )}
    </div>
  );
}
