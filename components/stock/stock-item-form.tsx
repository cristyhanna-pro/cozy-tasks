"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useCreateStockItem, useUpdateStockItem } from "@/hooks/use-stock";
import { uploadStockPhoto, useStockPhotoUrls } from "@/hooks/use-stock-photos";
import { localToday, remainingUnits } from "@/lib/stock";
import { stockItemSchema, type StockItemFormValues } from "@/lib/validations/stock";
import { actionButton, iconButton, monoLabel, ErrorText, DEFAULT_STOCK_EMOJI, STOCK_EMOJI_SUGGESTIONS } from "@/components/stock/stock-ui";
import { PhotoPicker } from "@/components/stock/photo-picker";
import type { StockItem } from "@/types/database.types";

type Field = Exclude<keyof StockItemFormValues, "photo_path" | "emoji">;

const FIELDS: { key: Field; label: string; hint?: string; numeric?: boolean; min?: number }[] = [
  { key: "name", label: "Nome" },
  { key: "category", label: "Categoria" },
  { key: "quantity", label: "Quantas você tem agora?", numeric: true, min: 0 },
  {
    key: "days_per_unit",
    label: "Quanto tempo dura 1 unidade? (dias)",
    hint: "Ex.: um pacote de café dura 10 dias → escreva 10. O app aprende com o tempo.",
    numeric: true,
    min: 1,
  },
  {
    key: "min_quantity",
    label: "Me avise quando restarem…",
    hint: "Ex.: 2 → avisamos quando sobrarem 2.",
    numeric: true,
    min: 0,
  },
];

const inputStyle: React.CSSProperties = {
  width: "100%",
  minHeight: "44px",
  padding: "0 16px",
  borderRadius: "var(--radius-full)",
  border: "none",
  boxShadow: "var(--shadow-float)",
  background: "var(--surface)",
  color: "var(--ink)",
  fontFamily: "var(--font-body)",
  fontSize: "16px", // 16px stops iOS from zooming on focus
};

interface StockItemFormProps {
  item: StockItem | null;
  onClose: () => void;
}

export function StockItemForm({ item, onClose }: StockItemFormProps) {
  const create = useCreateStockItem();
  const update = useUpdateStockItem();
  // Edit shows the estimated remaining units as the current quantity.
  const [initial] = useState<Record<Field, string>>(() => ({
    name: item?.name ?? "",
    category: item?.category ?? "",
    quantity: item ? String(remainingUnits(item, localToday())) : "",
    days_per_unit: item ? String(item.days_per_unit) : "",
    min_quantity: item ? String(item.min_quantity) : "2",
  }));
  const [values, setValues] = useState(initial);
  const initialEmoji = item?.emoji || DEFAULT_STOCK_EMOJI;
  const [emoji, setEmoji] = useState(initialEmoji);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [resizing, setResizing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<Error | null>(null);
  const { urls: photoUrls, error: photoUrlError } = useStockPhotoUrls(item?.photo_path ? [item.photo_path] : []);
  const mutation = item ? update : create;
  const busy = resizing || uploading || mutation.isPending;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || (!item && !photo)) return;
    const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
    const parsed = stockItemSchema.omit({ photo_path: true }).safeParse({
      name: values.name.trim(),
      category: values.category.trim() || undefined,
      quantity: num(values.quantity),
      days_per_unit: num(values.days_per_unit),
      min_quantity: num(values.min_quantity),
    });
    if (!parsed.success) {
      const bad = new Set(parsed.error.issues.map((i) => i.path[0]));
      setInvalid(`Verifique: ${FIELDS.filter((f) => bad.has(f.key)).map((f) => f.label).join(", ")}`);
      return;
    }
    const pickedEmoji = emoji.trim() || DEFAULT_STOCK_EMOJI;
    if (pickedEmoji.length > 16) {
      setInvalid("Verifique: Emoji da barra");
      return;
    }
    setInvalid(null);

    // Photo first, then the row: if the row fails, a leftover photo is acceptable.
    let photo_path: string | undefined;
    if (photo) {
      setUploading(true);
      setUploadError(null);
      try {
        photo_path = await uploadStockPhoto(photo);
      } catch (err) {
        setUploadError(err instanceof Error ? err : new Error("Não consegui enviar a foto."));
        return;
      } finally {
        setUploading(false);
      }
    }

    if (!item) {
      create.mutate({ ...parsed.data, emoji: pickedEmoji, photo_path: photo_path! }, { onSuccess: onClose });
      return;
    }
    // Send only what the user changed: an unchanged quantity would record a fake "contagem".
    // Compare parsed values, so "05" against a displayed "5" is not a change.
    const changed = Object.fromEntries(
      FIELDS.filter((f) => String(parsed.data[f.key] ?? "") !== initial[f.key]).map((f) => [f.key, parsed.data[f.key] ?? ""])
    ) as Partial<StockItemFormValues>;
    if (photo_path) changed.photo_path = photo_path;
    if (pickedEmoji !== initialEmoji) changed.emoji = pickedEmoji;
    if (Object.keys(changed).length === 0) return onClose();
    update.mutate({ id: item.id, data: changed }, { onSuccess: onClose });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-label={item ? "Editar item" : "Novo item"}
        className="w-full md:max-w-lg rounded-t-2xl md:rounded-2xl animate-fade-up flex flex-col"
        style={{ background: "var(--bg)", maxHeight: "92dvh" }}
      >
        <div className="flex items-center justify-between px-6 pt-3 pb-3 shrink-0" style={{ borderBottom: "1px solid var(--divider)" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "20px", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--blue-deep)" }}>
            {item ? "Editar item" : "Novo item"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Fechar" style={iconButton}>
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <PhotoPicker
              value={photo}
              previewUrl={item?.photo_path ? photoUrls[item.photo_path] ?? null : null}
              hasPhoto={!!item?.photo_path}
              onChange={setPhoto}
              onBusyChange={setResizing}
            />
            <ErrorText error={photoUrlError} />
          </div>
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label htmlFor={`stock-${f.key}`} style={{ ...monoLabel, color: "var(--ink-2)", display: "block", marginBottom: "6px" }}>
                {f.label}
              </label>
              <input
                id={`stock-${f.key}`}
                type={f.numeric ? "number" : "text"}
                inputMode={f.numeric ? "numeric" : undefined}
                min={f.min}
                step={f.numeric ? 1 : undefined}
                value={values[f.key]}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                placeholder={f.key === "category" ? "Opcional" : undefined}
                aria-describedby={f.hint ? `stock-${f.key}-hint` : undefined}
                style={inputStyle}
              />
              {f.hint && (
                <p id={`stock-${f.key}-hint`} style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--ink-3)", marginTop: "4px" }}>
                  {f.hint}
                </p>
              )}
            </div>
          ))}
          <div>
            <label htmlFor="stock-emoji" style={{ ...monoLabel, color: "var(--ink-2)", display: "block", marginBottom: "6px" }}>
              Emoji da barra
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {STOCK_EMOJI_SUGGESTIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEmoji(e)}
                  aria-label={`Usar ${e}`}
                  aria-pressed={emoji === e}
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "var(--radius-full)",
                    border: "none",
                    fontSize: "20px",
                    cursor: "pointer",
                    background: emoji === e ? "var(--blue-baby)" : "var(--surface)",
                    boxShadow: emoji === e ? "inset 0 0 0 2px var(--blue)" : "var(--shadow-float)",
                  }}
                >
                  {e}
                </button>
              ))}
              <input
                id="stock-emoji"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                maxLength={16}
                aria-describedby="stock-emoji-hint"
                style={{ ...inputStyle, width: "88px", textAlign: "center", fontSize: "20px" }}
              />
            </div>
            <p id="stock-emoji-hint" style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--ink-3)", marginTop: "4px" }}>
              Toque em um ou digite o seu.
            </p>
          </div>
          {invalid && (
            <p role="alert" style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--late)" }}>{invalid}</p>
          )}
          <ErrorText error={uploadError} />
          <ErrorText error={mutation.error} />
        </div>

        <div className="px-6 py-4 shrink-0" style={{ borderTop: "1px solid var(--divider)", paddingBottom: "max(env(safe-area-inset-bottom), 16px)" }}>
          <button
            type="submit"
            disabled={busy || (!item && !photo)}
            style={{ ...actionButton, width: "100%", background: "var(--blue-deep)", color: "white", border: "none", opacity: !item && !photo ? 0.5 : 1 }}
          >
            {uploading ? "Enviando foto" : mutation.isPending ? "Salvando" : item ? "Salvar" : "Cadastrar"}
          </button>
        </div>
      </form>
    </div>
  );
}
