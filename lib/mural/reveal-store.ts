import { create } from "zustand";
import type { RevealedCard } from "./reveal";

interface RevealState {
  queue: RevealedCard[];
  push: (cards: RevealedCard[]) => void;
  shift: () => void;
}

export const useRevealStore = create<RevealState>((set) => ({
  queue: [],
  push: (cards) => set((s) => ({ queue: [...s.queue, ...cards] })),
  shift: () => set((s) => ({ queue: s.queue.slice(1) })),
}));
