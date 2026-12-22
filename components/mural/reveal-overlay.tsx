"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CardCredit } from "@/components/mural/card-credit";
import { THEMES } from "@/lib/mural/pick";
import type { RevealedCard } from "@/lib/mural/reveal";
import { useRevealStore } from "@/lib/mural/reveal-store";

const hidden = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

/** Striped card back, shared with the dashboard teaser. */
export function cardBackStyle(golden: boolean, borderWidth = 6) {
  const [a, b] = golden ? ["#E6B84E", "#d4a43c"] : ["#2E4475", "#26395f"];
  return {
    background: `repeating-linear-gradient(45deg, ${a} 0 14px, ${b} 14px 28px)`,
    color: golden ? "#26395f" : "#E6B84E",
    border: `${borderWidth}px solid ${golden ? "#26395f" : "#E6B84E"}`,
  };
}

export function RevealOverlay() {
  const card = useRevealStore((s) => s.queue[0]);
  const shift = useRevealStore((s) => s.shift);
  // Keyed so each card gets a fresh dialog and flips again.
  return card ? <RevealDialog key={card.id} card={card} onClose={shift} /> : null;
}

function RevealDialog({ card, onClose }: { card: RevealedCard; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [reduced, setReduced] = useState<boolean | null>(null);
  const { photo, golden } = card;

  useEffect(() => {
    setReduced(localStorage.getItem("cozy_reduced_motion") === "true");
  }, []);

  // showModal gives focus trap and Esc (which fires onClose) for free.
  useEffect(() => {
    if (reduced === null) return;
    dialogRef.current?.showModal();
    buttonRef.current?.focus();
  }, [reduced]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Nova carta"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 m-0 flex h-dvh w-screen max-h-none max-w-none items-center justify-center border-0 bg-black/60 p-4"
    >
      {reduced !== null && (
        <div style={{ perspective: 1200, width: "min(100%, 340px)", height: "min(100%, 560px)" }}>
          <motion.div
            className="relative h-full w-full"
            style={{ transformStyle: "preserve-3d" }}
            initial={reduced ? { opacity: 0 } : { rotateY: 0 }}
            animate={reduced ? { opacity: 1 } : { rotateY: 180 }}
            transition={{ duration: reduced ? 0.3 : 0.8, ease: "easeInOut" }}
          >
            {!reduced && (
              <div
                aria-hidden
                className="absolute inset-0 flex items-center justify-center rounded-xl text-8xl font-bold"
                style={{ ...hidden, ...cardBackStyle(golden) }}
              >
                ?
              </div>
            )}
            <div
              className="absolute inset-0 flex flex-col gap-2 overflow-hidden rounded-xl p-3 text-center"
              style={{
                ...hidden,
                transform: reduced ? undefined : "rotateY(180deg)",
                background: "#FBF7EC",
                color: "#26395f",
                border: golden ? "4px solid #E6B84E" : undefined,
              }}
            >
              {/* The photo color stays visible if the image fails to load. */}
              <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg" style={{ background: photo.color }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={photo.alt} className="h-full w-full object-cover" />
                <span className="font-ui absolute left-2 top-2 rounded-full bg-white/90 px-3 py-1 text-xs">
                  {THEMES.find((t) => t.key === photo.theme)?.label}
                </span>
              </div>
              {golden && <p className="font-ui text-sm font-semibold" style={{ color: "#8a6510" }}>✦ Carta dourada</p>}
              <CardCredit photo={photo} />
              <button
                ref={buttonRef}
                type="button"
                onClick={onClose}
                className="font-ui rounded-lg px-4 py-2 text-sm"
                style={{ background: "#2E4475", color: "#fff" }}
              >
                Guardar no mural
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </dialog>
  );
}
