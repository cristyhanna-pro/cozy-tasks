"use client";

import Link from "next/link";
import { useStock } from "@/hooks/use-stock";
import { localToday, stockStatus, remainingUnits, daysUntilEmpty, formatQty } from "@/lib/stock";
import { daysLabel } from "@/components/stock/stock-ui";

const mono = {
  fontFamily: "var(--font-mono)",
  fontSize: "9px",
  letterSpacing: "0.26em",
  textTransform: "uppercase",
  color: "var(--ink-3)",
} as const;

export function BuySoonWidget() {
  const { data } = useStock();
  if (!data) return null; // loading or error: secondary widget stays silent

  const today = localToday();
  const rows = data
    .filter((i) => stockStatus(i, today) !== "ok")
    .map((i) => ({ item: i, days: daysUntilEmpty(i, today) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 5);
  if (rows.length === 0) return null;

  return (
    <section className="card-float p-4" aria-label="Comprar em breve">
      <Link
        href="/estoque"
        className="flex items-center gap-3 mb-3 transition-opacity hover:opacity-70"
        style={mono}
      >
        <span>Comprar em breve</span>
        <span>{rows.length}</span>
      </Link>
      <ul>
        {rows.map(({ item, days }, i) => (
          <li
            key={item.id}
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "14px",
              color: "var(--ink)",
              padding: "10px 0",
              borderTop: i ? "1px solid var(--divider)" : undefined,
            }}
          >
            {item.name} · {formatQty(remainingUnits(item, today), item.unit ?? "un")} {item.unit ?? "un"} ·{" "}
            <span style={{ color: "var(--ink-3)" }}>
              {days === 0 ? "acabou" : `acaba em ${daysLabel(days)}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
