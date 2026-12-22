"use client";

import { useEffect, useRef, useState } from "react";
import { resizeImage } from "@/lib/image-resize";
import { actionButton } from "@/components/stock/stock-ui";

interface PhotoPickerProps {
  value: Blob | null;
  /** The saved photo, shown while no new one is chosen. */
  previewUrl: string | null;
  /** A saved photo exists, even if its URL is not loaded yet. */
  hasPhoto?: boolean;
  onChange: (blob: Blob | null) => void;
  /** True while a chosen file is being resized: the parent must not save then. */
  onBusyChange?: (busy: boolean) => void;
  /** Blocks choosing another photo, e.g. while the parent is saving. */
  disabled?: boolean;
}

export function PhotoPicker({ value, previewUrl, hasPhoto = false, onChange, onBusyChange, disabled = false }: PhotoPickerProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Frees the previous object URL when a new photo replaces it, and the last one on unmount.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const src = (value && preview?.blob === value ? preview.url : null) ?? previewUrl;

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again
    if (!file) return;
    setBusy(true);
    onBusyChange?.(true);
    onChange(null); // drop the previous choice so it can't be saved while this one is prepared
    setError(null);
    try {
      const blob = await resizeImage(file);
      setPreview({ blob, url: URL.createObjectURL(blob) });
      onChange(blob);
      setChoosing(false);
    } catch {
      setError("Não consegui usar essa foto. Tente outra.");
      onChange(null);
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <div>
      <div
        className="flex items-center justify-center overflow-hidden"
        style={{
          aspectRatio: "4 / 3",
          borderRadius: "var(--radius-card)",
          border: src || hasPhoto ? "none" : "2px dashed var(--blue)",
          background: "rgba(207, 230, 247, 0.3)", // --blue-baby at 30%
          color: "var(--blue)",
          fontFamily: "var(--font-body)",
          fontSize: "14px",
        }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="Foto do produto" className="h-full w-full" style={{ objectFit: "cover" }} />
        ) : (
          <span>{busy ? "Preparando foto…" : hasPhoto ? "carregando…" : "📷 adicionar foto"}</span>
        )}
      </div>

      <div className="mt-2 flex gap-2">
        {(src || hasPhoto) && !choosing ? (
          <button type="button" disabled={disabled} onClick={() => setChoosing(true)} style={{ ...actionButton, flex: 1 }}>
            Trocar foto
          </button>
        ) : (
          <>
            <button type="button" disabled={disabled || busy} onClick={() => cameraRef.current?.click()} style={{ ...actionButton, flex: 1 }}>
              📷 Tirar foto
            </button>
            <button type="button" disabled={disabled || busy} onClick={() => galleryRef.current?.click()} style={{ ...actionButton, flex: 1 }}>
              🖼️ Galeria
            </button>
          </>
        )}
      </div>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={handleFile} />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={handleFile} />

      {error && (
        <p role="alert" style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--late)", marginTop: "8px" }}>
          {error}
        </p>
      )}
    </div>
  );
}
