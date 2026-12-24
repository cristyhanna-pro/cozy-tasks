import { z } from "zod";

const baseSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório").max(100),
  category: z.string().max(50).optional(),
  quantity: z.number().min(0).max(1_000_000),
  days_per_unit: z.number().int().min(1),
  min_quantity: z.number().min(0).max(1_000_000),
  unit: z.enum(["un", "kg", "L"]),
  price: z.number().min(0).max(1_000_000).nullable().optional(),
  photo_path: z.string().min(1),
});

export const stockItemSchema = baseSchema.extend({
  min_quantity: baseSchema.shape.min_quantity.default(2),
  unit: baseSchema.shape.unit.default("un"),
});
// No defaults here: a partial update must not reset omitted fields.
export const stockItemUpdateSchema = baseSchema.partial();

export type StockItemFormValues = z.infer<typeof stockItemSchema>;

export const dateSchema = z.string().date();
export const boughtSchema = z.number().positive().max(1_000_000);
export const countSchema = z.number().min(0).max(1_000_000);
