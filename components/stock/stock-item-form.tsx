"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useCreateStockItem, useUpdateStockItem } from "@/hooks/use-stock";
import { uploadStockPhoto, useStockPhotoUrls } from "@/hooks/use-stock-photos";
import { formatNumber, formatQty, localToday, parsePrice, parseQty, remainingUnits } from "@/lib/stock";
import { stockItemSchema, type StockItemFormValues } from "@/lib/validations/stock";
import { actionButton, iconButton, monoLabel, ErrorText } from "@/components/stock/stock-ui";
import { PhotoPicker } from "@/components/stock/photo-picker";
import type { StockItem, StockUnit } from "@/types/database.types";

type Field = Exclude<keyof StockItemFormValues, "photo_path" | "unit">;
type FieldDef = { key: Field; label: string; hint?: string; numeric?: boolean };

const UNITS: { value: StockUnit; label: string }[] = [
  { value: "un", label: "Unidade" },
  { value: "kg", label: "Kg" },
  { value: "L", label: "Litro" },
];

const UNIT_TEXT: Record<StockUnit, { qty: string; one: string; price: string; dpuHint: string; minHint: string; qtyHint?: string }> = {
  un: {
    price: "Preço de 1 unidade ou pacote (R$)",
    qty: "Quantas você tem agora?",
    one: "1 unidade",
    dpuHint: "Ex.: um pacote de café dura 10 dias → escreva 10. O app aprende com o tempo.",
    minHint: "Ex.: 2 → avisamos quando sobrarem 2. A última quase no fim sempre avisa.",
  },
  kg: {
    price: "Preço do kg (R$)",
    qty: "Quantos kg você tem agora?",
    one: "1 kg",
    dpuHint: "Ex.: 1 kg de carne dura 5 dias → escreva 5. O app aprende com o tempo.",
    minHint: "Ex.: 0,5 → avisamos quando sobrar meio kg.",
    qtyHint: "Pode usar vírgula: 1,5 = um quilo e meio.",
  },
  L: {
    price: "Preço do litro (R$)",
    qty: "Quantos litros você tem agora?",
    one: "1 litro",
    dpuHint: "Ex.: 1 litro de soro dura 20 dias → escreva 20. O app aprende com o tempo.",
    minHint: "Ex.: 0,5 → avisamos quando sobrar meio litro.",
    qtyHint: "Pode usar vírgula: 0,5 = meio litro.",
  },
};

/** Blank is "no value" (only price may be blank; the others then fail validation). */
const optionalNum = (v: string) => (v.trim() === "" ? null : parseQty(v));
const optionalPrice = (v: string) => (v.trim() === "" ? null : parsePrice(v));

const defaultMin = (unit: StockUnit) => (unit === "un" ? "2" : "0,5");

function fieldsFor(unit: StockUnit): FieldDef[] {
  const t = UNIT_TEXT[unit];
  return [
    { key: "name", label: "Nome" },
    { key: "category", label: "Categoria" },
    { key: "quantity", label: t.qty, hint: t.qtyHint, numeric: true },
    { key: "days_per_unit", label: `Quanto tempo dura ${t.one}? (dias)`, hint: t.dpuHint, numeric: true },
    { key: "min_quantity", label: "Me avise quando restarem…", hint: t.minHint, numeric: true },
    { key: "price", label: t.price, hint: "Opcional. Serve para estimar quanto você gasta por mês.", numeric: true },
  ];
}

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
  const startUnit: StockUnit = item?.unit ?? "un";
  // Edit shows the estimated remaining amount as the current quantity.
  const [initial] = useState<Record<Field, string>>(() => ({
    name: item?.name ?? "",
    category: item?.category ?? "",
    quantity: item ? formatQty(remainingUnits(item, localToday()), startUnit) : "",
    days_per_unit: item ? String(item.days_per_unit) : "",
    min_quantity: item ? formatNumber(item.min_quantity) : "2",
    price: item?.price != null ? formatNumber(item.price) : "",
  }));
  const [values, setValues] = useState(initial);
  const [unit, setUnit] = useState<StockUnit>(startUnit);
  const unitChanged = !!item && unit !== startUnit;
  const fields = fieldsFor(unit);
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
    const parsed = stockItemSchema.omit({ photo_path: true }).safeParse({
      name: values.name.trim(),
      category: values.category.trim() || undefined,
      quantity: parseQty(values.quantity),
      days_per_unit: parseQty(values.days_per_unit),
      min_quantity: parseQty(values.min_quantity),
      price: optionalPrice(values.price),
      unit,
    });
    if (!parsed.success) {
      const bad = new Set(parsed.error.issues.map((i) => i.path[0]));
      setInvalid(`Verifique: ${fields.filter((f) => bad.has(f.key)).map((f) => f.label).join(", ")}`);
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
      create.mutate({ ...parsed.data, photo_path: photo_path! }, { onSuccess: onClose });
      return;
    }
    // Send only what the user changed: an unchanged quantity would record a fake "contagem".
    // Compare parsed values, so "05" or "1,5" against a displayed "5" or "1,5" is not a change.
    // A new unit always resends quantity and duration: the action requires both.
    const isChange = (f: FieldDef) =>
      (unitChanged && f.key !== "name" && f.key !== "category") ||
      (f.numeric ? (parsed.data[f.key] ?? null) !== (f.key === "price" ? optionalPrice : optionalNum)(initial[f.key]) : String(parsed.data[f.key] ?? "") !== initial[f.key]);
    const changed = Object.fromEntries(
      // A blank price is sent as null, which clears it.
      fields.filter(isChange).map((f) => [f.key, f.key === "price" ? parsed.data.price ?? null : parsed.data[f.key] ?? ""])
    ) as Partial<StockItemFormValues>;
    if (unitChanged) changed.unit = unit;
    if (photo_path) changed.photo_path = photo_path;
    if (Object.keys(changed).length === 0) return onClose();
    update.mutate({ id: item.id, data: changed }, { onSuccess: onClose });
  }

  const renderField = (f: FieldDef) => (
    <div key={f.key}>
      <label htmlFor={`stock-${f.key}`} style={{ ...monoLabel, color: "var(--ink-2)", display: "block", marginBottom: "6px" }}>
        {f.label}
      </label>
      <input
        id={`stock-${f.key}`}
        type="text"
        inputMode={f.key === "days_per_unit" ? "numeric" : f.numeric ? "decimal" : undefined}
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
  );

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
          {fields.slice(0, 2).map(renderField)}
          <div>
            <p style={{ ...monoLabel, color: "var(--ink-2)", marginBottom: "6px" }}>Como você mede?</p>
            <div role="group" aria-label="Medida" className="flex gap-2">
              {UNITS.map((u) => (
                <button
                  key={u.value}
                  type="button"
                  aria-pressed={unit === u.value}
                  onClick={() => {
                    if (u.value === unit) return;
                    const back = u.value === startUnit;
                    if (item) {
                      // A different unit invalidates the amount, duration and alert threshold ("2 un" is not "2 kg").
                      setValues((v) => ({
                        ...v,
                        quantity: back ? initial.quantity : "",
                        days_per_unit: back ? initial.days_per_unit : "",
                        min_quantity: back ? initial.min_quantity : "",
                        price: back ? initial.price : "",
                      }));
                    } else {
                      // New item: swap the untouched default threshold (2 un would make 1,5 kg "acabando" at once).
                      setValues((v) => (v.min_quantity === defaultMin(unit) ? { ...v, min_quantity: defaultMin(u.value) } : v));
                    }
                    setUnit(u.value);
                  }}
                  style={{ ...actionButton, ...(unit === u.value && { background: "var(--blue-deep)", color: "white" }) }}
                >
                  {u.label}
                </button>
              ))}
            </div>
            {unitChanged && (
              <p style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--ink-3)", marginTop: "4px" }}>
                Trocou a medida: preencha quantidade, duração e aviso de novo (o preço também, se quiser).
              </p>
            )}
          </div>
          {fields.slice(2).map(renderField)}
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
