import type { CSSProperties } from "react";

// Shared bits for the Estoque screens.

export const monoLabel: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "10px",
  letterSpacing: "0.14em",
  textTransform: "uppercase",
};

export const actionButton: CSSProperties = {
  ...monoLabel,
  minHeight: "44px",
  minWidth: "44px",
  padding: "0 14px",
  borderRadius: "10px",
  border: "1px solid var(--border-strong)",
  background: "none",
  color: "var(--ink)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px",
};

export const numberInput: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "16px", // 16px stops iOS from zooming on focus
  width: "72px",
  minHeight: "44px",
  padding: "0 10px",
  borderRadius: "10px",
  border: "1px solid var(--border-strong)",
  background: "var(--surface)",
  color: "var(--ink)",
};

export function ErrorText({ error }: { error: Error | null | undefined }) {
  if (!error) return null;
  return (
    <p role="alert" style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--late)", marginTop: "8px" }}>
      {error.message}
    </p>
  );
}

export const daysLabel = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;
