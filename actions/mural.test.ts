import { describe, it, expect, vi } from "vitest";
import { assignPhotos } from "@/lib/mural/assign";
import type { MuralPhoto } from "@/lib/mural/pick";

const { createClient, pool } = vi.hoisted(() => ({
  createClient: vi.fn(),
  pool: ["p1", "p2", "p3", "p4", "p5"].map((id) => ({
    id, theme: "praia", url: `${id}.jpg`, thumb: `${id}-t.jpg`, color: "#000", alt: id, author: "a",
  })),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/mural/pool", () => ({
  getPool: () => pool,
  getPhoto: (id: string) => pool.find((p) => p.id === id),
}));

import { getFeedPhotos } from "./mural";

type Result = { data?: unknown; error?: { message: string } | null };

/** Chainable query fake: awaiting it yields the table's result. */
function setup(results: Record<string, Result> = {}, user: { id: string } | null = { id: "u1" }) {
  const calls: [string, string, unknown[]][] = [];
  createClient.mockResolvedValue({
    auth: { getUser: async () => ({ data: { user } }) },
    from: (table: string) => {
      const q: object = new Proxy({}, {
        get: (_, method: string) => {
          if (method === "then") {
            return (ok: (v: unknown) => unknown) => ok({ data: [], error: null, ...results[table] });
          }
          return (...args: unknown[]) => { calls.push([table, method, args]); return q; };
        },
      });
      return q;
    },
  });
  return calls;
}

// Whole pool photo: the Home dialog needs the author fields for the Unsplash credit.
const feed = (id: string) => pool.find((p) => p.id === id)!;
const assigned = (owned: string[], taskIds: string[], taskId: string) =>
  assignPhotos(pool as unknown as MuralPhoto[], new Set(owned), taskIds).get(taskId)!.id;

describe("getFeedPhotos", () => {
  it("requires a session", async () => {
    setup({}, null);
    expect(await getFeedPhotos()).toEqual({ error: "Não autenticado" });
  });

  it("gives carded tasks their card photo and open tasks the assigned one", async () => {
    // t1 is pending again after undo; golden p2 has no task but still blocks its photo.
    const calls = setup({
      mural_cards: { data: [{ task_id: "t1", photo_id: "p1" }, { task_id: null, photo_id: "p2" }, { task_id: "done-carded", photo_id: "p3" }] },
      tasks: { data: [{ id: "t1", status: "todo" }, { id: "t2", status: "todo" }] },
    });
    expect(await getFeedPhotos()).toEqual({
      photos: {
        t1: feed("p1"),
        "done-carded": feed("p3"),
        t2: feed(assigned(["p1", "p2", "p3"], ["t1", "t2"], "t2")),
      },
    });
    // Done tasks never enter the candidate set, so they get no entry without a card.
    expect(calls).toContainEqual(["tasks", "not", ["status", "in", "(done,cancelled)"]]);
    expect(calls).toContainEqual(["tasks", "eq", ["user_id", "u1"]]);
  });

  it("counts a reopened carded task as a candidate, like the reveal does", async () => {
    // Sorted first, t0 takes a slot, so it can change which photo t9 gets.
    const ids = Array.from({ length: 30 }, (_, i) => `t${i + 1}`);
    const taskId = ids.find((id) => assigned(["p1"], ["a", id], id) !== assigned(["p1"], [id], id))!;
    setup({
      mural_cards: { data: [{ task_id: "a", photo_id: "p1" }] },
      tasks: { data: [{ id: "a", status: "todo" }, { id: taskId, status: "todo" }] },
    });
    expect(await getFeedPhotos()).toMatchObject({
      photos: { [taskId]: feed(assigned(["p1"], ["a", taskId], taskId)) },
    });
  });

  it.each(["mural_cards", "tasks"])("returns the %s read error", async (table) => {
    setup({ [table]: { data: null, error: { message: "boom" } } });
    expect(await getFeedPhotos()).toEqual({ error: "boom" });
  });
});
