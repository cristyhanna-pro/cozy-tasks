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
  borderRadius: "var(--radius-full)",
  border: "none",
  background: "var(--surface)",
  boxShadow: "var(--shadow-float)",
  color: "var(--ink)",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px",
};

/** Bare icon button (close, edit): no pill behind it. */
export const iconButton: CSSProperties = { ...actionButton, padding: 0, background: "none", boxShadow: "none" };

export const numberInput: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "16px", // 16px stops iOS from zooming on focus
  width: "72px",
  minHeight: "44px",
  padding: "0 10px",
  borderRadius: "var(--radius-full)",
  border: "none",
  boxShadow: "var(--shadow-float)",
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

export const DEFAULT_STOCK_EMOJI = "❤️";
export const STOCK_EMOJI_SUGGESTIONS = ["❤️", "🧴", "🧻", "☕", "🍫", "🧼", "🪥", "💊"];
