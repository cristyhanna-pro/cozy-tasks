import { describe, expect, it } from "vitest";
import { boughtSchema, countSchema, stockItemSchema, stockItemUpdateSchema } from "./stock";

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
  it("accepts decimals and a unit, defaults unit to un", () => {
    const r = stockItemSchema.parse({ name: "Carne", quantity: 1.5, days_per_unit: 10, min_quantity: 0.25, photo_path: "u/p.jpg" });
    expect(r.unit).toBe("un");
    expect(stockItemSchema.safeParse({ name: "x", quantity: 1, days_per_unit: 3, photo_path: "u/p.jpg", unit: "g" }).success).toBe(false);
    expect(stockItemUpdateSchema.safeParse({ unit: "kg" }).success).toBe(true);
  });
  it("price is optional, nullable and not negative", () => {
    const base = { name: "x", quantity: 1, days_per_unit: 3, photo_path: "u/p.jpg" };
    expect(stockItemSchema.parse(base).price).toBeUndefined();
    expect(stockItemSchema.parse({ ...base, price: 45.9 }).price).toBe(45.9);
    expect(stockItemUpdateSchema.parse({ price: null }).price).toBeNull();
    expect(stockItemSchema.safeParse({ ...base, price: -1 }).success).toBe(false);
  });
  it("bought must be positive, decimals allowed", () => {
    expect(boughtSchema.safeParse(0.5).success).toBe(true);
    expect(boughtSchema.safeParse(0).success).toBe(false);
    expect(countSchema.safeParse(0.15).success).toBe(true);
  });
});
