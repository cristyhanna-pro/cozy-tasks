"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Check } from "lucide-react";
import { useStock, useMarkRestocked, useMarkEmpty } from "@/hooks/use-stock";
import { localToday, remainingUnits, stockStatus, daysUntilEmpty, type StockStatus } from "@/lib/stock";
import { StockItemDrawer } from "@/components/stock/stock-item-drawer";
import { StockItemForm } from "@/components/stock/stock-item-form";
import { actionButton, monoLabel, numberInput, ErrorText, daysLabel } from "@/components/stock/stock-ui";
import type { StockItem } from "@/types/database.types";

// Colors from the design system's semantic tokens (success = accent, warning, danger).
const STATUS: Record<StockStatus, { label: string; color: string }> = {
  ok:       { label: "OK",       color: "var(--accent)" },
  acabando: { label: "Acabando", color: "#B45309" },
  acabou:   { label: "Acabou",   color: "#9B3A3A" },
};

export function StockView() {
  const { data: items = [], isLoading, error } = useStock();
  const [formItem, setFormItem] = useState<StockItem | null | undefined>(undefined); // undefined = closed, null = new
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const drawerItem = items.find((i) => i.id === drawerId) ?? null;
  const today = localToday();

  return (
    <>
      <div className="flex flex-col min-h-screen">
        <div className="max-w-2xl mx-auto w-full px-6 pt-8 pb-0 animate-fade-up">
          <div className="flex items-end justify-between gap-4 pb-5" style={{ borderBottom: "1px solid var(--border)" }}>
            <h1 style={{
              fontFamily: "var(--font-display)",
              fontWeight: 800,
              fontSize: "clamp(2.4rem, 5vw, 3.6rem)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              lineHeight: 0.9,
              color: "var(--ink)",
            }}>
              Estoque
            </h1>
            <button onClick={() => setFormItem(null)} className="hidden md:inline-flex transition-opacity hover:opacity-80" style={actionButton}>
              <Plus size={12} />
              Novo item
            </button>
          </div>
        </div>

        <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-5 animate-appear delay-1">
          {isLoading && (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 animate-shimmer" style={{ border: "1px solid var(--hairline-paper)", borderRadius: "14px" }} />
              ))}
            </div>
          )}

          <ErrorText error={error} />

          {!isLoading && !error && items.length === 0 && (
            <p className="pt-10 text-center" style={{ fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--ink-3)" }}>
              Nenhum item ainda. Toque em + para cadastrar.
            </p>
          )}

          <AnimatePresence mode="popLayout">
            {items.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16, transition: { duration: 0.2 } }}
                transition={{ duration: 0.22 }}
              >
                <StockCard item={item} today={today} onOpen={() => setDrawerId(item.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <button
        onClick={() => setFormItem(null)}
        aria-label="Novo item"
        className="md:hidden fixed bottom-20 right-4 w-14 h-14 text-white flex items-center justify-center z-40 transition-all hover:opacity-90"
        style={{ background: "var(--bg-olive)", border: "none", borderRadius: "50%" }}
      >
        <Plus size={24} />
      </button>

      {formItem !== undefined && <StockItemForm item={formItem} onClose={() => setFormItem(undefined)} />}

      <AnimatePresence>
        {drawerItem && (
          <StockItemDrawer
            key={drawerItem.id}
            item={drawerItem}
            onClose={() => setDrawerId(null)}
            onEdit={() => { setDrawerId(null); setFormItem(drawerItem); }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function StockCard({ item, today, onOpen }: { item: StockItem; today: string; onOpen: () => void }) {
  const [mode, setMode] = useState<"buy" | "empty" | null>(null);
  const [bought, setBought] = useState("1");
  const restock = useMarkRestocked();
  const empty = useMarkEmpty();

  const remaining = remainingUnits(item, today);
  const status = STATUS[stockStatus(item, today)];
  const days = daysUntilEmpty(item, today);
  const boughtN = Number(bought);
  const boughtValid = Number.isInteger(boughtN) && boughtN >= 1;

  function confirmBuy() {
    if (!boughtValid || restock.isPending) return; // Enter bypasses the disabled button
    restock.mutate({ id: item.id, bought: boughtN }, { onSuccess: () => { setMode(null); setBought("1"); } });
  }

  function confirmEmpty() {
    if (empty.isPending) return;
    empty.mutate(item.id, { onSuccess: () => setMode(null) });
  }

  return (
    <div
      style={{
        padding: "14px 16px",
        background: "rgba(255,255,255,0.72)",
        borderRadius: "14px",
        marginBottom: "8px",
        borderLeft: `3px solid ${status.color}`,
      }}
    >
      <button
        onClick={onOpen}
        aria-label={`Detalhes de ${item.name}`}
        className="w-full flex items-center gap-3 text-left"
        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, minHeight: "44px" }}
      >
        <div className="flex-1 min-w-0">
          <p className="truncate" style={{ fontFamily: "var(--font-body)", fontSize: "15px", color: "var(--ink)", lineHeight: 1.3 }}>
            {item.name}
          </p>
          <p style={{ ...monoLabel, fontSize: "9px", color: "var(--ink-3)", marginTop: "4px" }}>
            {item.category ? `${item.category} · ` : ""}
            {stockStatus(item, today) === "acabou" ? "sem estoque" : `acaba em ${daysLabel(days)}`}
          </p>
        </div>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "26px", color: "var(--ink)", lineHeight: 1 }}>
          {remaining}
        </span>
        <span
          className="shrink-0"
          style={{ ...monoLabel, fontSize: "9px", color: status.color, border: `1px solid ${status.color}`, padding: "3px 8px", borderRadius: "100px" }}
        >
          {status.label}
        </span>
      </button>

      <div className="flex items-center gap-2 mt-3 flex-wrap">
        {mode === "buy" ? (
          <>
            <label htmlFor={`buy-${item.id}`} style={{ ...monoLabel, color: "var(--ink-2)" }}>Quantos?</label>
            <input
              id={`buy-${item.id}`}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={bought}
              onChange={(e) => setBought(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmBuy()}
              autoFocus
              style={numberInput}
            />
            <button
              onClick={confirmBuy}
              disabled={!boughtValid || restock.isPending}
              aria-label={`Confirmar compra de ${bought} ${item.name}`}
              style={{ ...actionButton, background: "var(--bg-olive)", color: "white", border: "none", opacity: boughtValid ? 1 : 0.5 }}
            >
              <Check size={14} />
              {restock.isPending ? "Salvando" : "Confirmar"}
            </button>
            <button onClick={() => setMode(null)} style={actionButton}>Cancelar</button>
          </>
        ) : mode === "empty" ? (
          <>
            <button
              onClick={confirmEmpty}
              disabled={empty.isPending}
              aria-label={`Confirmar que ${item.name} acabou`}
              style={{ ...actionButton, background: "#9B3A3A", color: "white", border: "none" }}
            >
              {empty.isPending ? "Salvando" : "Confirmar: acabou"}
            </button>
            <button onClick={() => setMode(null)} style={actionButton}>Cancelar</button>
          </>
        ) : (
          <>
            <button onClick={() => { restock.reset(); setMode("buy"); }} aria-label={`Comprei ${item.name}`} style={actionButton}>
              Comprei
            </button>
            <button onClick={() => { empty.reset(); setMode("empty"); }} aria-label={`${item.name} acabou`} style={actionButton}>
              Acabou
            </button>
          </>
        )}
      </div>

      <ErrorText error={restock.error ?? empty.error} />
    </div>
  );
}
