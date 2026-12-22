"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { cardBackStyle } from "@/components/mural/reveal-overlay";
import { useMuralCards } from "@/hooks/use-mural";
import { localToday } from "@/lib/stock";

export function NextCardTeaser({ reducedMotion }: { reducedMotion: boolean }) {
  const { data } = useMuralCards();
  const exhausted = !!data && data.poolSize > 0 && data.cards.length >= data.poolSize;
  const todays = data?.cards.filter((c) => c.revealed_on === localToday()) ?? [];

  return (
    <div className="rounded-[20px] p-5" style={{ background: "#1C3A30", color: "#F2ECE1" }}>
      <div className="flex items-center gap-4">
        <motion.div
          aria-hidden
          className="flex h-24 w-16 shrink-0 items-center justify-center rounded-lg text-3xl font-bold"
          style={cardBackStyle(false, 3)}
          animate={{ rotate: reducedMotion ? 0 : [0, -6, 6, -3, 0] }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.6, repeat: Infinity, repeatDelay: 1.8 }}
        >
          ?
        </motion.div>
        <div className="font-ui min-w-0">
          <p className="text-base font-semibold">Sua próxima carta</p>
          {exhausted ? (
            <p className="text-sm opacity-80">Você revelou todas! Novas cartas em breve.</p>
          ) : (
            <>
              <p className="text-sm opacity-80">Conclua 1 tarefa para virar.</p>
              <p className="text-sm" style={{ color: "#E6B84E" }}>Feche o dia e ganhe uma carta dourada ✦</p>
            </>
          )}
        </div>
      </div>

      {todays.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="font-ui mr-1 text-xs opacity-70">Viradas hoje · {todays.length}</p>
          {todays.map(({ id, photo, golden }) => (
            <Link
              key={id}
              href="/mural"
              aria-label={`Ver carta${golden ? " dourada" : ""} no mural: ${photo.alt}`}
              className="h-14 w-11 overflow-hidden rounded-md"
              style={{ background: photo.color, border: golden ? "2px solid #E6B84E" : undefined }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.thumb} alt="" className="h-full w-full object-cover" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
