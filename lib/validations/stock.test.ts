import { describe, expect, it } from "vitest";
import { stockItemSchema, stockItemUpdateSchema } from "./stock";

describe("stock schemas", () => {
  it("update schema does not inject min_quantity", () => {
    const r = stockItemUpdateSchema.safeParse({ name: "x" });
    expect(r.success && "min_quantity" in r.data).toBe(false);
  });
  it("create schema defaults min_quantity to 2", () => {
    const r = stockItemSchema.parse({ name: "x", quantity: 1, days_per_unit: 3, photo_path: "u/p.jpg" });
    expect(r.min_quantity).toBe(2);
  });
  it("create schema requires photo_path", () => {
    expect(stockItemSchema.safeParse({ name: "x", quantity: 1, days_per_unit: 3 }).success).toBe(false);
  });
  it("update schema accepts a missing photo_path", () => {
    expect(stockItemUpdateSchema.safeParse({ name: "x" }).success).toBe(true);
  });
});
