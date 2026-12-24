"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { X, Trash2, Pencil, Check } from "lucide-react";
import { format, parseISO } from "date-fns";
import {
  useStockEvents,
  useCountStock,
  useDeleteStockItem,
  useMarkRestocked,
  useMarkEmpty,
  useUpdateStockItem,
} from "@/hooks/use-stock";
import { uploadStockPhoto } from "@/hooks/use-stock-photos";
import {
  formatBRL,
  formatNumber,
  formatQty,
  monthlyCost,
  levelQuantity,
  localToday,
  openLevel,
  parseQty,
  remainingUnits,
  stockStatus,
  type OpenLevel,
  type StockStatus,
} from "@/lib/stock";
import { actionButton, iconButton, monoLabel, numberInput, ErrorText, daysLabel } from "@/components/stock/stock-ui";
import { PhotoPicker } from "@/components/stock/photo-picker";
import type { StockItem, StockEvent } from "@/types/database.types";

const EVENT_LABEL: Record<StockEvent["type"], (n: string) => string> = {
  compra:   (n) => `Comprou ${n}`,
  acabou:   () => "Acabou",
  contagem: (n) => `Contou ${n}`,
};

const LEVELS: { value: OpenLevel; label: string }[] = [
  { value: "cheio", label: "Cheio" },
  { value: "metade", label: "Metade" },
  { value: "quase", label: "Quase no fim" },
  { value: "acabou", label: "Acabou" },
];

const STATUS: Record<StockStatus, { label: string; color: string }> = {
  ok:       { label: "OK",       color: "var(--blue)" },
  acabando: { label: "Acabando", color: "#B4512A" },
  acabou:   { label: "Acabou",   color: "var(--late)" },
};

interface StockItemDrawerProps {
  item: StockItem;
  photoUrl: string | null;
  photoUrlError: Error | null;
  onClose: () => void;
  onEdit: () => void;
}

export function StockItemDrawer({ item, photoUrl, photoUrlError, onClose, onEdit }: StockItemDrawerProps) {
  const today = localToday();
  const unit = item.unit ?? "un"; // rows read before the unit migration
  const remaining = remainingUnits(item, today);
  const level = openLevel(remaining);
  const shown = formatQty(remaining, unit);
  const cost = monthlyCost(item);
  const status = STATUS[stockStatus(item, today)];
  const [qty, setQty] = useState(String(shown));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mode, setMode] = useState<"buy" | "empty" | null>(null);
  const [bought, setBought] = useState("1");
  const [newPhoto, setNewPhoto] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<Error | null>(null);
  const { data: events = [], isLoading, error: eventsError } = useStockEvents(item.id);
  const count = useCountStock();
  const del = useDeleteStockItem();
  const restock = useMarkRestocked();
  const empty = useMarkEmpty();
  const update = useUpdateStockItem();

  // Resync after a save or a refetch changes the displayed estimate.
  const [prevShown, setPrevShown] = useState(shown);
  if (prevShown !== shown) {
    setPrevShown(shown);
    setQty(shown);
  }

  const qtyN = parseQty(qty);
  const changed = Number.isFinite(qtyN) && qtyN >= 0 && qtyN !== parseQty(shown);
  const learned = events.some((e) => e.observed_days_per_unit !== null);
  const boughtN = parseQty(bought);
  const boughtValid = Number.isFinite(boughtN) && boughtN > 0;
  const savingPhoto = uploading || update.isPending;

  function saveCount() {
    // Only a real change is a count: an unchanged value would record a fake "contagem" and skew the learned duration.
    if (changed && !count.isPending) count.mutate({ id: item.id, quantity: qtyN });
  }

  function pickLevel(next: OpenLevel) {
    // Same level is not a count; "Acabou" on an empty estimate still confirms it (records the event, buy task today).
    if ((next === level && next !== "acabou") || count.isPending) return;
    const q = levelQuantity(remaining, next);
    if (q === 0) {
      empty.reset();
      setMode("empty"); // the last one ran out: same confirm as "Acabou"
      return;
    }
    count.mutate({ id: item.id, quantity: q });
  }

  function confirmBuy() {
    if (!boughtValid || restock.isPending) return; // Enter bypasses the disabled button
    restock.mutate({ id: item.id, bought: boughtN }, { onSuccess: () => { setMode(null); setBought("1"); } });
  }

  function confirmEmpty() {
    if (empty.isPending) return;
    empty.mutate(item.id, { onSuccess: () => setMode(null) });
  }

  function pickPhoto(blob: Blob | null) {
    setNewPhoto(blob);
    setUploadError(null);
    update.reset();
  }

  async function savePhoto() {
    if (!newPhoto || savingPhoto) return;
    setUploading(true);
    setUploadError(null);
    let photo_path: string;
    try {
      photo_path = await uploadStockPhoto(newPhoto);
    } catch (err) {
      setUploadError(err instanceof Error ? err : new Error("Não consegui enviar a foto."));
      return;
    } finally {
      setUploading(false);
    }
    update.mutate({ id: item.id, data: { photo_path } }, { onSuccess: () => setNewPhoto(null) });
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
          borderLeft: "1px solid var(--divider)",
          boxShadow: "-8px 0 32px rgba(38,43,48,0.08)",
        }}
      >
        <div
          className="flex items-center justify-between gap-3 px-5 py-2 shrink-0"
          style={{ borderBottom: "1px solid var(--divider)" }}
        >
          <div className="min-w-0">
            <h2 className="truncate" style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--blue-deep)", lineHeight: 1.2 }}>
              {item.name}
            </h2>
            {item.category && (
              <p style={{ ...monoLabel, fontSize: "9px", color: "var(--ink-3)" }}>{item.category}</p>
            )}
          </div>
          <div className="flex items-center shrink-0">
            <button onClick={onEdit} aria-label="Editar item" style={iconButton}>
              <Pencil size={16} />
            </button>
            <button onClick={onClose} aria-label="Fechar" style={iconButton}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          <div>
            <PhotoPicker value={newPhoto} previewUrl={photoUrl} hasPhoto={!!item.photo_path} onChange={pickPhoto} disabled={savingPhoto} />
            {newPhoto && (
              <div className="mt-2 flex gap-2">
                <button
                  onClick={savePhoto}
                  disabled={savingPhoto}
                  style={{ ...actionButton, flex: 1, background: "var(--blue-deep)", color: "white", border: "none" }}
                >
                  {uploading ? "Enviando foto" : update.isPending ? "Salvando" : "Salvar foto"}
                </button>
                <button onClick={() => pickPhoto(null)} disabled={savingPhoto} style={actionButton}>Cancelar</button>
              </div>
            )}
            <ErrorText error={uploadError ?? update.error ?? photoUrlError} />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                style={{ ...monoLabel, fontSize: "9px", color: status.color, border: `1px solid ${status.color}`, padding: "3px 8px", borderRadius: "100px" }}
              >
                {status.label}
              </span>
              {mode === "buy" ? (
                <>
                  <label htmlFor={`buy-${item.id}`} style={{ ...monoLabel, color: "var(--ink-2)" }}>{unit === "un" ? "Quantos?" : `Quantos ${unit}?`}</label>
                  <input
                    id={`buy-${item.id}`}
                    type="text"
                    inputMode="decimal"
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
                    style={{ ...actionButton, background: "var(--blue-deep)", color: "white", border: "none", opacity: boughtValid ? 1 : 0.5 }}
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
                    style={{ ...actionButton, background: "var(--late)", color: "white", border: "none" }}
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
                  {unit !== "un" && (
                    <button onClick={() => { empty.reset(); setMode("empty"); }} aria-label={`${item.name} acabou`} style={actionButton}>
                      Acabou
                    </button>
                  )}
                </>
              )}
            </div>
            <ErrorText error={restock.error ?? empty.error} />
          </div>

          {unit === "un" && (
            <div>
              <p id="stock-level" style={{ ...monoLabel, color: "var(--ink-2)", marginBottom: "6px" }}>Nível da que está aberta</p>
              <div role="group" aria-labelledby="stock-level" className="flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <button
                    key={l.value}
                    aria-pressed={level === l.value}
                    onClick={() => pickLevel(l.value)}
                    disabled={count.isPending}
                    style={{ ...actionButton, ...(level === l.value && { background: "var(--blue-deep)", color: "white" }) }}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="stock-count" style={{ ...monoLabel, color: "var(--ink-2)", display: "block", marginBottom: "6px" }}>
              Quantidade atual ({unit})
            </label>
            <div className="flex items-center gap-2">
              <input
                id="stock-count"
                type="text"
                inputMode="decimal"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveCount()}
                style={numberInput}
              />
              {changed && (
                <button
                  onClick={saveCount}
                  disabled={count.isPending}
                  style={{ ...actionButton, background: "var(--blue-deep)", color: "white", border: "none" }}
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
            {cost !== null && (
              <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--ink-2)", marginTop: "6px" }}>
                ≈ {formatBRL(cost)} por mês
              </p>
            )}
          </div>

          <div style={{ height: "1px", background: "var(--divider)" }} />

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
                  style={{ borderBottom: "1px solid var(--divider)", fontFamily: "var(--font-body)", fontSize: "14px", color: "var(--ink)" }}
                >
                  <span>{EVENT_LABEL[e.type](formatNumber(e.quantity))}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--ink-3)" }}>
                    {format(parseISO(e.occurred_on), "dd/MM")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="px-5 py-4 shrink-0" style={{ borderTop: "1px solid var(--divider)" }}>
          <button
            onClick={handleDelete}
            disabled={del.isPending}
            aria-label={confirmDelete ? "Confirmar exclusão do item" : "Excluir item"}
            style={{
              ...actionButton,
              width: "100%",
              color: confirmDelete ? "white" : "var(--late)",
              background: confirmDelete ? "var(--late)" : "var(--surface)",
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
