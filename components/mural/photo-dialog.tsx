"use client";

import { useEffect, useRef } from "react";
import { CardCredit } from "@/components/mural/card-credit";
import type { MuralPhoto } from "@/lib/mural/pick";

type Props = { url: string; alt: string; color: string; credit?: MuralPhoto; onClose: () => void };

export function PhotoDialog({ url, alt, color, credit, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // close() rather than unmounting, so the browser returns focus to the thumbnail.
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Carta ampliada"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="fixed inset-0 m-0 flex h-dvh w-screen max-h-none max-w-none items-center justify-center border-0 bg-black/60 p-4"
    >
      <div className="card-float flex max-w-full flex-col items-center gap-2 p-3" style={{ color: "var(--blue-deep)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt}
          width={credit?.width}
          height={credit?.height}
          className="h-auto max-h-[70dvh] w-auto max-w-full rounded-lg"
          style={{ background: color }}
        />
        {credit && <CardCredit photo={credit} />}
        <button
          type="button"
          onClick={close}
          className="font-ui rounded-lg px-4 py-2 text-sm"
          style={{ background: "var(--blue)", color: "#fff" }}
        >
          Fechar
        </button>
      </div>
    </dialog>
  );
}
