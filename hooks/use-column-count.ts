"use client";

import { useEffect, useState, type RefObject } from "react";
import { columnsFor } from "@/lib/columns";

/** Column count from the element's own width; 2 until measured (matches the phone layout and SSR). */
export function useColumnCount(ref: RefObject<HTMLElement | null>): number {
  const [n, setN] = useState(2);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setN(columnsFor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return n;
}
