import { z } from "zod";

const baseSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório").max(100),
  category: z.string().max(50).optional(),
  quantity: z.number().int().min(0),
  days_per_unit: z.number().int().min(1),
  min_quantity: z.number().int().min(0),
  photo_path: z.string().min(1),
  emoji: z.string().trim().min(1).max(16).optional(),
});

export const stockItemSchema = baseSchema.extend({ min_quantity: baseSchema.shape.min_quantity.default(2) });
// No defaults here: a partial update must not reset omitted fields.
export const stockItemUpdateSchema = baseSchema.partial();

export type StockItemFormValues = z.infer<typeof stockItemSchema>;

export const dateSchema = z.string().date();
export const boughtSchema = z.number().int().min(1);
export const countSchema = z.number().int().min(0);
