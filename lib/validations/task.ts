import { z } from "zod";

export const taskSchema = z.object({
  title: z.string().min(1, "Título é obrigatório").max(200),
  description: z.string().max(2000).optional(),
  status: z.enum(["todo", "in_progress", "done", "cancelled"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  due_date: z.string().date("Data inválida").optional(),
  category: z.enum(["domestico", "estudos", "trabalho", "compromissos", "outros"]),
});

export type TaskFormValues = z.infer<typeof taskSchema>;

export const PRIORITY_LABELS: Record<string, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

export const STATUS_LABELS: Record<string, string> = {
  todo: "A Fazer",
  in_progress: "Em Progresso",
  done: "Concluído",
  cancelled: "Cancelado",
};

export const PRIORITY_COLORS: Record<string, string> = {
  low: "text-success bg-success/10",
  medium: "text-warning bg-warning/10",
  high: "text-danger bg-danger/10",
  urgent: "text-danger bg-danger/20 font-semibold",
};

export const PRIORITY_DOT: Record<string, string> = {
  urgent: "#C94040",
  high: "#E07B3A",
  medium: "#E6B84E",
  low: "#2B5C85",
};

export const RECURRENCE_LABELS: Record<string, string> = {
  daily: "Diária",
  weekdays: "Dias úteis (seg a sex)",
  weekly: "Semanal",
  monthly: "Mensal",
  custom: "Personalizada",
};

export const CATEGORY_LABELS: Record<string, string> = {
  domestico:    "Doméstico",
  estudos:      "Estudos",
  trabalho:     "Trabalho",
  compromissos: "Compromissos",
  outros:       "Outros",
};

export const CATEGORY_ORDER: Array<{ key: string; label: string }> = [
  { key: "domestico",    label: "Doméstico" },
  { key: "estudos",      label: "Estudos" },
  { key: "trabalho",     label: "Trabalho" },
  { key: "compromissos", label: "Compromissos" },
  { key: "outros",       label: "Outros" },
];
