import { z } from "zod";

export const goalsSchema = z.array(z.string().trim().min(1).max(60)).length(3);
export const goalIndexSchema = z.number().int().min(0).max(2);

const answer = z.string().trim().min(1).max(2000);
export const goalReportSchema = z.object({
  dificil: answer,
  mudou: answer,
  orgulho: answer,
  livre: z.string().trim().max(4000).optional(),
});

export type GoalReport = z.infer<typeof goalReportSchema>;
