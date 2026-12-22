import { describe, expect, it } from "vitest";
import { isDayClosed, pickPhoto, type MuralPhoto, type MuralTheme } from "./pick";

const photo = (id: string, theme: MuralTheme): MuralPhoto => ({
  id, theme, url: "", thumb: "", color: "#000000", width: 1, height: 1,
  alt: "", author: "", author_url: "", photo_url: "",
});
const pool = [photo("a", "praia"), photo("b", "praia"), photo("c", "arte"), photo("d", "arte")];
const owned = (...ids: string[]) =>
  pool.filter(p => ids.includes(p.id)).map(p => ({ photo_id: p.id, theme: p.theme }));
const rands = [0, 0.3, 0.5, 0.7, 0.999];

describe("pickPhoto", () => {
  it("returns null when every photo is owned", () => {
    expect(pickPhoto(pool, owned("a", "b", "c", "d"))).toBeNull();
  });

  it("never returns an owned photo", () => {
    for (const r of rands) {
      expect(pickPhoto(pool.slice(0, 3), owned("a", "b"), () => r)?.id).toBe("c");
    }
  });

  it("never returns an owned photo from the chosen theme", () => {
    for (const r of rands) expect(["b", "d"]).toContain(pickPhoto(pool, owned("a", "c"), () => r)?.id);
  });

  it("prefers the least-revealed theme", () => {
    for (const r of rands) expect(pickPhoto(pool, owned("a"), () => r)?.theme).toBe("arte");
  });
});

const TODAY = "2026-03-10";
const at = (day: string) => new Date(`${day}T12:00:00`).toISOString();
const task = (status: string, due: string | null, updated = TODAY) =>
  ({ status, due_date: due, updated_at: at(updated) }) as Parameters<typeof isDayClosed>[0][number];

describe("isDayClosed", () => {
  it("is true when tasks due today are done and one was done today", () => {
    expect(isDayClosed([task("done", TODAY), task("done", TODAY, "2026-03-09")], TODAY)).toBe(true);
  });

  it("is false when a task due today is pending", () => {
    expect(isDayClosed([task("done", TODAY), task("todo", TODAY)], TODAY)).toBe(false);
  });

  it("ignores pending overdue tasks", () => {
    expect(isDayClosed([task("done", TODAY), task("todo", "2026-03-09")], TODAY)).toBe(true);
  });

  it("is false when nothing was completed today", () => {
    expect(isDayClosed([task("done", TODAY, "2026-03-09")], TODAY)).toBe(false);
    expect(isDayClosed([], TODAY)).toBe(false);
  });

  it("ignores cancelled tasks", () => {
    expect(isDayClosed([task("done", TODAY), task("cancelled", TODAY)], TODAY)).toBe(true);
    expect(isDayClosed([task("cancelled", TODAY)], TODAY)).toBe(false);
  });

  it("uses a custom dayOf to map updated_at to a day", () => {
    const tasks = [task("done", TODAY, "2026-01-01")];
    expect(isDayClosed(tasks, TODAY)).toBe(false);
    expect(isDayClosed(tasks, TODAY, () => TODAY)).toBe(true);
  });
});
