"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { columnsFor } from "@/lib/columns";

// Phones (also in landscape) always keep the 2-column layout.
const count = (el: HTMLElement) => (window.innerWidth < 768 ? 2 : columnsFor(el.clientWidth));

/** Column count from the element's own width; 2 until measured (matches the phone layout and SSR). */
export function useColumnCount(ref: RefObject<HTMLElement | null>): number {
  const [n, setN] = useState(2);
  // Layout effect: measure before paint, so desktop doesn't flash the 2-column layout first.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setN(count(el));
    const ro = new ResizeObserver(() => setN(count(el)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return n;
}
