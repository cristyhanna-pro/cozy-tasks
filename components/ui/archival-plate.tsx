"use client";

import { useState } from "react";

interface ArchivalPlateProps {
  src: string;
  alt?: string;
  mode?: "paper" | "slate";
  caption?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function ArchivalPlate({
  src,
  alt = "",
  mode = "paper",
  caption = "FIG. 01",
  className,
  style,
}: ArchivalPlateProps) {
  const [error, setError] = useState(false);

  const imgStyle: React.CSSProperties =
    mode === "paper"
      ? { filter: "grayscale(100%) contrast(120%) sepia(18%)", mixBlendMode: "multiply" as const, opacity: 0.85 }
      : { filter: "grayscale(100%) contrast(115%)", mixBlendMode: "luminosity" as const, opacity: 0.28 };

  if (error || !src) {
    return (
      <div
        className={className}
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "6px",
          opacity: 0.18,
          ...style,
        }}
      >
        <div style={{ position: "absolute", inset: "8px", border: "1px solid currentColor", opacity: 0.4 }} />
        <span style={{ fontFamily: "var(--font-mono)", fontSize: "9px", letterSpacing: "0.2em", textTransform: "uppercase", position: "relative" }}>
          {caption}
        </span>
        <div style={{ width: "20px", height: "1px", background: "currentColor", opacity: 0.4 }} />
        <span style={{ fontFamily: "var(--font-cormorant)", fontStyle: "italic", fontSize: "9px", opacity: 0.5, position: "relative", textAlign: "center", padding: "0 12px" }}>
          /public/art/
        </span>
      </div>
    );
  }

  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <img
        src={src}
        alt={alt}
        onError={() => setError(true)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          objectPosition: "center",
          ...imgStyle,
        }}
      />
      {caption && (
        <span
          style={{
            position: "absolute",
            bottom: "4px",
            right: "6px",
            fontFamily: "var(--font-mono)",
            fontSize: "8px",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            opacity: 0.4,
          }}
        >
          {caption}
        </span>
      )}
    </div>
  );
}
