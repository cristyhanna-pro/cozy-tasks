"use client";

import { useState } from "react";
import { PhotoDialog } from "@/components/mural/photo-dialog";
import { useMuralCards } from "@/hooks/use-mural";
import { THEMES, type MuralTheme } from "@/lib/mural/pick";
import type { RevealedCard } from "@/lib/mural/reveal";

export function MuralView() {
  const { data, isLoading, error } = useMuralCards();
  const [theme, setTheme] = useState<MuralTheme | null>(null); // null = todas
  const [selected, setSelected] = useState<RevealedCard | null>(null);

  const cards = data?.cards ?? [];
  const golden = cards.filter((c) => c.golden).length;
  const shown = theme ? cards.filter((c) => c.photo.theme === theme) : cards;
  const chips = [
    { key: null, label: "Todas" },
    ...THEMES.map((t) => ({ key: t.key, label: `${t.label} ${cards.filter((c) => c.photo.theme === t.key).length}` })),
  ];

  return (
    <div className="max-w-3xl xl:max-w-6xl mx-auto w-full px-6 pt-8 pb-6 animate-fade-up">
      <div className="pb-5">
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: "clamp(2.4rem, 5vw, 3.6rem)",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          lineHeight: 0.9,
          color: "var(--blue-deep)",
        }}>
          Meu mural
        </h1>
        {data && (
          <p className="font-ui mt-3 text-sm" style={{ color: "var(--ink-3)" }}>
            {cards.length} {cards.length === 1 ? "carta" : "cartas"} · {golden} {golden === 1 ? "dourada" : "douradas"}
          </p>
        )}
      </div>

      {isLoading && (
        <div className="mt-5 h-40 animate-shimmer" style={{ borderRadius: "var(--radius-card)" }} />
      )}

      {error && (
        <p role="alert" className="font-ui pt-10 text-center text-sm" style={{ color: "var(--late)" }}>
          {error.message}
        </p>
      )}

      {data && cards.length === 0 && (
        <p className="pt-10 text-center" style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--ink-3)" }}>
          Conclua sua primeira tarefa para virar a primeira carta.
        </p>
      )}

      {cards.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 py-5" role="group" aria-label="Filtrar por tema">
            {chips.map(({ key, label }) => (
              <button
                key={key ?? "all"}
                type="button"
                aria-pressed={theme === key}
                onClick={() => setTheme(key)}
                className="card-float font-ui px-3 py-2 text-xs"
                style={{
                  borderRadius: "var(--radius-full)",
                  background: theme === key ? "var(--blue)" : "var(--surface)",
                  color: theme === key ? "#fff" : "var(--ink-3)",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {shown.length === 0 && (
            <p className="font-ui text-center text-sm" style={{ color: "var(--ink-3)" }}>
              Nenhuma carta neste tema ainda.
            </p>
          )}

          <ul className="columns-2 gap-3 md:columns-3 xl:columns-4">
            {shown.map((card) => (
              <li key={card.id} className="mb-3 break-inside-avoid p-[3px]">
                <button
                  type="button"
                  onClick={() => setSelected(card)}
                  aria-label={`Ampliar carta${card.golden ? " dourada" : ""}: ${card.photo.alt}`}
                  className="block w-full rounded-2xl shadow-[var(--shadow-float)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.photo.thumb}
                    alt=""
                    loading="lazy"
                    className="w-full rounded-2xl"
                    style={{
                      aspectRatio: `${card.photo.width} / ${card.photo.height}`,
                      background: card.photo.color,
                      objectFit: "cover",
                      // Border, not outline: the button's outline belongs to the focus ring.
                      border: card.golden ? "3px solid var(--gold)" : undefined,
                    }}
                  />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {selected && (
        <PhotoDialog
          url={selected.photo.url}
          alt={selected.photo.alt}
          color={selected.photo.color}
          credit={selected.photo}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
