"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useStock } from "@/hooks/use-stock";
import { useStockPhotoUrls } from "@/hooks/use-stock-photos";
import { localToday, stockStatus, daysUntilEmpty, stockFill } from "@/lib/stock";
import { StockItemDrawer } from "@/components/stock/stock-item-drawer";
import { StockItemForm } from "@/components/stock/stock-item-form";
import { ErrorText, daysLabel, DEFAULT_STOCK_EMOJI } from "@/components/stock/stock-ui";
import type { StockItem } from "@/types/database.types";

export function StockView() {
  const { data: items = [], isLoading, error } = useStock();
  const { urls: photoUrls, error: photoUrlError } = useStockPhotoUrls(items.flatMap((i) => (i.photo_path ? [i.photo_path] : [])));
  const [formItem, setFormItem] = useState<StockItem | null | undefined>(undefined); // undefined = closed, null = new
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const drawerItem = items.find((i) => i.id === drawerId) ?? null;
  const today = localToday();
  const endingThisWeek = items.filter((i) => stockStatus(i, today) !== "acabou" && daysUntilEmpty(i, today) <= 7).length;
  const urlOf = (i: StockItem) => (i.photo_path ? photoUrls[i.photo_path] ?? null : null);

  return (
    <>
      <div className="max-w-2xl mx-auto w-full px-5 pt-8 pb-24">
        <header className="animate-fade-up">
          <h1 style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: "clamp(2.2rem, 7vw, 3.2rem)",
            textTransform: "uppercase",
            letterSpacing: "0.03em",
            lineHeight: 1,
            color: "var(--blue-deep)",
          }}>
            Estoque
          </h1>
          {!isLoading && !error && (
            <p className="font-ui mt-1 text-sm" style={{ color: "var(--ink-3)" }}>
              {endingThisWeek} acabando esta semana
            </p>
          )}
        </header>

        <ErrorText error={error} />
        <ErrorText error={photoUrlError} />

        <div className="mt-5 grid grid-cols-2 gap-3 animate-appear delay-1">
          {isLoading
            ? [1, 2, 3, 4].map((i) => <div key={i} className="animate-shimmer" style={{ aspectRatio: "3 / 4", borderRadius: "var(--radius-card)" }} />)
            : (
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.22 }}
                  >
                    <StockCard item={item} today={today} photoUrl={urlOf(item)} onOpen={() => setDrawerId(item.id)} />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}

          {!isLoading && (
            <button
              onClick={() => setFormItem(null)}
              className="flex flex-col items-center justify-center text-center transition-opacity hover:opacity-80"
              style={{
                minHeight: "160px",
                borderRadius: "var(--radius-card)",
                border: "2px dashed var(--blue)",
                background: "transparent",
                color: "var(--blue)",
                fontFamily: "var(--font-body)",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <b>📷 Novo produto</b>
              <span style={{ fontSize: "11px", color: "var(--ink-3)" }}>comece pela foto</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile FAB, above the bottom nav (same as Tarefas) */}
      <button
        onClick={() => setFormItem(null)}
        aria-label="Novo produto"
        className="md:hidden fixed right-4 h-12 w-12 rounded-full text-white flex items-center justify-center z-40"
        style={{
          bottom: "calc(max(env(safe-area-inset-bottom), 8px) + 68px)",
          background: "var(--blue)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        <Plus size={24} />
      </button>

      {formItem !== undefined && <StockItemForm item={formItem} onClose={() => setFormItem(undefined)} />}

      <AnimatePresence>
        {drawerItem && (
          <StockItemDrawer
            key={drawerItem.id}
            item={drawerItem}
            photoUrl={urlOf(drawerItem)}
            photoUrlError={photoUrlError}
            onClose={() => setDrawerId(null)}
            onEdit={() => { setDrawerId(null); setFormItem(drawerItem); }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function durationPill(item: StockItem, today: string): { label: string; bg: string; color: string } {
  const status = stockStatus(item, today);
  const days = daysLabel(daysUntilEmpty(item, today));
  if (status === "acabou") return { label: "acabou", bg: "rgba(201, 64, 64, 0.12)", color: "var(--late)" };
  if (status === "acabando") return { label: `acaba em ${days}`, bg: "#FBE3D9", color: "#B4512A" };
  return { label: `dura ${days}`, bg: "var(--blue-baby)", color: "var(--blue-deep)" };
}

const BAR_COLOR = { ok: "var(--blue)", acabando: "var(--gold)", acabou: "var(--late)" } as const;

/** Level bar with the item's emoji riding the end of the fill. */
function StockBar({ item, today }: { item: StockItem; today: string }) {
  const pct = Math.round(stockFill(item, today) * 100);
  return (
    <div aria-hidden style={{ position: "relative", marginTop: "24px" }}>
      <span
        style={{
          position: "absolute",
          bottom: "100%",
          left: `clamp(10px, ${pct}%, calc(100% - 10px))`,
          transform: "translateX(-50%)",
          marginBottom: "2px",
          fontSize: "18px",
          lineHeight: 1,
          transition: "left 0.4s ease",
        }}
      >
        {item.emoji || DEFAULT_STOCK_EMOJI}
      </span>
      <div style={{ height: "10px", borderRadius: "99px", background: "var(--divider)", overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", borderRadius: "99px", background: BAR_COLOR[stockStatus(item, today)], transition: "width 0.4s ease" }} />
      </div>
    </div>
  );
}

function StockCard({ item, today, photoUrl, onOpen }: { item: StockItem; today: string; photoUrl: string | null; onOpen: () => void }) {
  const pill = durationPill(item, today);
  return (
    <button
      onClick={onOpen}
      aria-label={`Detalhes de ${item.name}, ${Math.round(stockFill(item, today) * 100)}% restante`}
      className="card-float w-full overflow-hidden text-left"
      style={{ cursor: "pointer", padding: 0, display: "block" }}
    >
      <div
        className="flex items-center justify-center"
        style={{ aspectRatio: "4 / 3", background: "var(--blue-baby)", color: "var(--blue-deep)", fontFamily: "var(--font-body)", fontSize: "12px" }}
      >
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt="" className="h-full w-full" style={{ objectFit: "cover" }} />
        ) : (
          // A saved photo whose signed URL is not ready never shows the "add" prompt.
          item.photo_path ? "carregando…" : "📷 adicionar foto"
        )}
      </div>
      <div style={{ padding: "8px 10px 10px" }}>
        <p className="truncate" style={{ fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "12px", color: "var(--ink)" }}>
          {item.name}
        </p>
        <StockBar item={item} today={today} />
        <span
          className="inline-block mt-2"
          style={{ fontFamily: "var(--font-body)", fontSize: "10px", padding: "2px 8px", borderRadius: "99px", background: pill.bg, color: pill.color }}
        >
          {pill.label}
        </span>
      </div>
    </button>
  );
}
