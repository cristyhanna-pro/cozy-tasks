"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { remainingUnits, stockFill, stockStatus, type StockStatus } from "@/lib/stock";
import { DEFAULT_STOCK_EMOJI } from "@/components/stock/stock-ui";
import type { StockItem } from "@/types/database.types";

const BAR_COLOR: Record<StockStatus, string> = { ok: "var(--blue)", acabando: "var(--gold)", acabou: "var(--late)" };
// shortcut: past this many units the sticks get too thin, so the bar draws one continuous fill instead.
const MAX_STICKS = 24;

type BarProps = { emoji: string | null; total: number; left: number; status: StockStatus; big?: boolean; animate?: boolean };

/** One stick per unit from the last count; `left` (in units, fractional) fills them, so the unit in use drains day by day. */
export function StockBar({ emoji, total, left, status, big = false, animate = true }: BarProps) {
  const slots = Math.max(1, total);
  const pct = Math.min(100, (left / slots) * 100);
  const ease = animate ? "0.4s ease" : "0s";
  const fill = (share: number) => (
    <div style={{ width: `${share * 100}%`, height: "100%", borderRadius: "3px", background: BAR_COLOR[status], transition: `width ${ease}` }} />
  );
  return (
    <div aria-hidden style={{ position: "relative", marginTop: big ? "34px" : "24px" }}>
      <span
        style={{
          position: "absolute",
          bottom: "100%",
          left: `clamp(${big ? 14 : 10}px, ${pct}%, calc(100% - ${big ? 14 : 10}px))`,
          transform: "translateX(-50%)",
          marginBottom: "3px",
          fontSize: big ? "26px" : "18px",
          lineHeight: 1,
          transition: `left ${ease}`,
        }}
      >
        {emoji || DEFAULT_STOCK_EMOJI}
      </span>
      <div
        style={{
          display: "flex",
          gap: "3px",
          height: big ? "26px" : "16px",
          padding: "3px",
          borderRadius: big ? "9px" : "7px",
          border: "2px solid var(--blue-deep)",
          background: "var(--surface)",
        }}
      >
        {slots > MAX_STICKS ? (
          <div style={{ flex: 1 }}>{fill(pct / 100)}</div>
        ) : (
          Array.from({ length: slots }, (_, i) => (
            <div key={i} style={{ flex: 1, borderRadius: "3px", background: "var(--divider)", overflow: "hidden" }}>
              {fill(Math.min(1, Math.max(0, left - i)))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** Bar props for an item today. */
export function barFor(item: StockItem, today: string) {
  return {
    emoji: item.emoji,
    total: item.quantity,
    left: stockFill(item, today) * item.quantity,
    status: stockStatus(item, today),
  };
}

/** Draggable bar for the item sheet. It only proposes a count: `onChange` feeds the "Quantidade atual" field, which saves. */
export function StockLevelSlider({ item, today, value, onChange, disabled }: { item: StockItem; today: string; value: number | null; onChange: (n: number) => void; disabled: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const total = item.quantity;
  const now = remainingUnits(item, today);
  const off = disabled || total === 0;
  const units = value ?? now;
  const bar =
    value === null
      ? barFor(item, today)
      : { emoji: item.emoji, total, left: value, status: stockStatus({ ...item, quantity: value, last_counted_on: today }, today) };

  const unitsAt = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (x - r.left) / r.width));
    return Math.min(total, Math.round(share * total + 0.3)); // a tap on a stick's body counts that stick
  };

  function down(e: PointerEvent<HTMLDivElement>) {
    if (off) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    onChange(unitsAt(e.clientX));
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (off || step === undefined) return;
    e.preventDefault();
    onChange(Math.min(total, Math.max(0, units + step)));
  }

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={off ? -1 : 0}
      aria-label={`Quantas unidades de ${item.name} restam`}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={units}
      aria-valuetext={`${units} de ${total}`}
      aria-disabled={off}
      onPointerDown={down}
      onPointerMove={(e) => active && onChange(unitsAt(e.clientX))}
      onPointerUp={() => setActive(false)}
      onPointerCancel={() => setActive(false)}
      onKeyDown={key}
      // pan-y keeps vertical scrolling of the sheet; sideways moves drag the bar.
      style={{ touchAction: "pan-y", cursor: off ? "default" : "grab", padding: "4px 0 12px", opacity: total === 0 ? 0.5 : 1 }}
    >
      <StockBar {...bar} big animate={!active} />
    </div>
  );
}
