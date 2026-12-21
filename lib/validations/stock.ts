import { z } from "zod";

export const stockItemSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório").max(100),
  category: z.string().max(50).optional(),
  quantity: z.number().int().min(0),
  days_per_unit: z.number().int().min(1),
  min_quantity: z.number().int().min(0).default(2),
});

export type StockItemFormValues = z.infer<typeof stockItemSchema>;

export const dateSchema = z.string().date();
export const boughtSchema = z.number().int().min(1);
export const countSchema = z.number().int().min(0);
