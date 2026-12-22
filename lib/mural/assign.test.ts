import { describe, it, expect } from "vitest";
import { assignPhotos, photoHash } from "./assign";
import type { MuralPhoto } from "./pick";

const pool = ["p1", "p2", "p3", "p4", "p5"].map(id => ({ id, theme: "arte" }) as MuralPhoto);
const ids = ["t1", "t2", "t3", "t4"];
const chosen = (m: Map<string, MuralPhoto>) => [...m].map(([task, p]) => [task, p.id]).sort();

describe("photoHash", () => {
  it("is a stable unsigned FNV-1a 32-bit of taskId:photoId", () => {
    expect(photoHash("t1", "p1")).toBe(photoHash("t1", "p1"));
    for (const id of ids) {
      expect(photoHash(id, "p1")).toBeGreaterThanOrEqual(0);
      expect(photoHash(id, "p1")).toBeLessThan(2 ** 32);
    }
    // Known answer for the string "t1:p1".
    expect(photoHash("t1", "p1")).toBe(0x53f815d7);
  });
});

describe("assignPhotos", () => {
  it("ignores the input order of taskIds", () => {
    const reversed = assignPhotos(pool, new Set(), [...ids].reverse());
    expect(chosen(reversed)).toEqual(chosen(assignPhotos(pool, new Set(), ids)));
  });

  it("never returns an owned photo nor repeats one", () => {
    const map = assignPhotos(pool, new Set(["p1", "p3"]), ids);
    const photos = [...map.values()].map(p => p.id);
    expect(photos).toHaveLength(3);
    expect(new Set(photos).size).toBe(3);
    expect(photos).not.toContain("p1");
    expect(photos).not.toContain("p3");
  });

  it("is empty when every photo is owned", () => {
    expect(assignPhotos(pool, new Set(pool.map(p => p.id)), ids).size).toBe(0);
  });

  it("keeps earlier tasks' photos when a later id is added", () => {
    const before = assignPhotos(pool, new Set(), ids);
    const after = assignPhotos(pool, new Set(), [...ids, "z9"]);
    after.delete("z9");
    expect(chosen(after)).toEqual(chosen(before));
  });
});
