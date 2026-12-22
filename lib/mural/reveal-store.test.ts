import { describe, it, expect } from "vitest";
import { useRevealStore } from "./reveal-store";
import type { RevealedCard } from "./reveal";

const card = (id: string) => ({ id }) as RevealedCard;
const ids = () => useRevealStore.getState().queue.map((c) => c.id);

describe("useRevealStore", () => {
  it("queues cards in push order and shifts the oldest first", () => {
    const { push, shift } = useRevealStore.getState();
    push([card("a"), card("b")]);
    push([card("c")]);
    expect(ids()).toEqual(["a", "b", "c"]);
    shift();
    expect(ids()).toEqual(["b", "c"]);
    shift();
    shift();
    shift();
    expect(ids()).toEqual([]);
  });
});
