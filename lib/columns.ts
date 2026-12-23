/** How many masonry columns fit `width` px: at least 2 (the phone layout), at most `max`, none narrower than `minWidth`. */
export function columnsFor(width: number, minWidth = 200, max = 4): number {
  return Math.min(max, Math.max(2, Math.floor(width / minWidth)));
}
