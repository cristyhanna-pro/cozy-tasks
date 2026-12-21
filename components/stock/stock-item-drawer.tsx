"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { X, Trash2, Pencil } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useStockEvents, useCountStock, useDeleteStockItem } from "@/hooks/use-stock";
import { localToday, remainingUnits } from "@/lib/stock";
import { actionButton, monoLabel, numberInput, ErrorText, daysLabel } from "@/components/stock/stock-ui";
import type { StockItem, StockEvent } from "@/types/database.types";

const EVENT_LABEL: Record<StockEvent["type"], (n: number) => string> = {
  compra:   (n) => `Comprou ${n}`,
  acabou:   () => "Acabou",
  contagem: (n) => `Contou ${n}`,
};

interface StockItemDrawerProps {
  item: StockItem;
  onClose: () => void;
  onEdit: () => void;
}

export function StockItemDrawer({ item, onClose, onEdit }: StockItemDrawerProps) {
  const shown = remainingUnits(item, localToday());
  const [qty, setQty] = useState(String(shown));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { data: events = [], isLoading, error: eventsError } = useStockEvents(item.id);
  const count = useCountStock();
  const del = useDeleteStockItem();

  // Resync after a save or a refetch changes the displayed estimate.
  const [prevShown, setPrevShown] = useState(shown);
  if (prevShown !== shown) {
    setPrevShown(shown);
    setQty(String(shown));
  }

  const qtyN = Number(qty);
  const changed = qty !== "" && Number.isInteger(qtyN) && qtyN >= 0 && qtyN !== shown;
  const learned = events.some((e) => e.observed_days_per_unit !== null);

  function saveCount() {
    // Only a real change is a count: an unchanged value would record a fake "contagem" and skew the learned duration.
    if (changed && !count.isPending) count.mutate({ id: item.id, quantity: qtyN });
  }

  function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    if (del.isPending) return;
    del.mutate(item.id, { onSuccess: onClose });
  }

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />

      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        role="dialog"
        aria-label={`Detalhes de ${item.name}`}
        className="fixed right-0 top-0 bottom-0 z-50 flex flex-col"
        style={{
          width: "min(480px, 100vw)",
          background: "var(--bg)",
          borderLeft: "1px solid var(--border)",
          boxShadow: "-8px 0 32px rgba(38,43,48,0.08)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-2 shrink-0"
          style={{ borderBottom: "1px solid var(--border)", background: "var(--surface-2)" }}
        >
          <span style={{ ...monoLabel, fontSize: "9px", letterSpacing: "0.28em", color: "var(--ink-3)" }}>
            Item do estoque
          </span>
          <div className="flex items-center">
            <button onClick={onEdit} aria-label="Editar item" style={{ ...actionButton, border: "none", padding: 0 }}>
              <Pencil size={16} />
            </button>
            <button onClick={onClose} aria-label="Fechar" style={{ ...actionButton, border: "none", padding: 0 }}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          <div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: 800, letterSpacing: "0.04em", color: "var(--ink)", lineHeight: 1.2 }}>
              {item.name}
            </h2>
            {item.category && (
              <p style={{ ...monoLabel, fontSize: "9px", color: "var(--ink-3)", marginTop: "4px" }}>{item.category}</p>
            )}
          </div>

          <div>
            <label htmlFor="stock-count" style={{ ...monoLabel, color: "var(--ink-2)", display: "block", marginBottom: "6px" }}>
              Quantidade atual
            </label>
            <div className="flex items-center gap-2">
              <input
                id="stock-count"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveCount()}
                style={numberInput}
              />
              {changed && (
                <button
                  onClick={saveCount}
                  disabled={count.isPending}
                  style={{ ...actionButton, background: "var(--bg-olive)", color: "white", border: "none" }}
                >
                  {count.isPending ? "Salvando" : "Salvar contagem"}
                </button>
              )}
            </div>
            <ErrorText error={count.error} />
            {learned && (
              <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-2)", marginTop: "10px" }}>
                duração aprendida: {daysLabel(item.days_per_unit)}
              </p>
            )}
          </div>

          <div style={{ height: "1px", background: "var(--border)" }} />

          <div>
            <p style={{ ...monoLabel, color: "var(--ink-2)", marginBottom: "8px" }}>Histórico</p>
            {isLoading && <div className="h-10 animate-shimmer" />}
            <ErrorText error={eventsError} />
            {!isLoading && events.length === 0 && (
              <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-3)" }}>Nenhum registro ainda.</p>
            )}
            <ul>
              {events.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center justify-between py-2"
                  style={{ borderBottom: "1px solid var(--hairline-paper)", fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--ink)" }}
                >
                  <span>{EVENT_LABEL[e.type](e.quantity)}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--ink-3)" }}>
                    {format(parseISO(e.occurred_on), "dd/MM")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="px-5 py-4 shrink-0" style={{ borderTop: "1px solid var(--border)" }}>
          <button
            onClick={handleDelete}
            disabled={del.isPending}
            aria-label={confirmDelete ? "Confirmar exclusão do item" : "Excluir item"}
            style={{
              ...actionButton,
              width: "100%",
              color: confirmDelete ? "white" : "#9B3A3A",
              background: confirmDelete ? "#9B3A3A" : "none",
              borderColor: "#9B3A3A",
            }}
          >
            <Trash2 size={14} />
            {confirmDelete ? "Toque de novo para excluir" : "Excluir item"}
          </button>
          <ErrorText error={del.error} />
        </div>
      </motion.div>
    </>
  );
}
