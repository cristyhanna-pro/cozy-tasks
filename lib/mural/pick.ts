import { format } from "date-fns";
import type { Task } from "@/types/database.types";

export type MuralTheme = "natureza" | "paisagens" | "praia" | "arte" | "texturas" | "moda";

export interface MuralPhoto {
  id: string;
  theme: MuralTheme;
  url: string;
  thumb: string;
  color: string;
  width: number;
  height: number;
  alt: string;
  author: string;
  author_url: string;
  photo_url: string;
}

export const THEMES: { key: MuralTheme; label: string }[] = [
  { key: "natureza", label: "Natureza" },
  { key: "paisagens", label: "Paisagens" },
  { key: "praia", label: "Praia" },
  { key: "arte", label: "Arte" },
  { key: "texturas", label: "Texturas" },
  { key: "moda", label: "Moda" },
];

// Sorteia uma foto ainda não revelada, favorecendo os temas com menos cartas.
export function pickPhoto(
  pool: MuralPhoto[],
  owned: { photo_id: string; theme: string }[],
  rand: () => number = Math.random,
): MuralPhoto | null {
  const ownedIds = new Set(owned.map(o => o.photo_id));
  const free = pool.filter(p => !ownedIds.has(p.id));
  if (free.length === 0) return null;

  const count = (theme: string) => owned.filter(o => o.theme === theme).length;
  const themes = [...new Set(free.map(p => p.theme))];
  const min = Math.min(...themes.map(count));
  const choose = <T>(list: T[]) => list[Math.floor(rand() * list.length)];

  const theme = choose(themes.filter(t => count(t) === min));
  return choose(free.filter(p => p.theme === theme));
}

const localDay = (iso: string) => format(new Date(iso), "yyyy-MM-dd");

// Dia fechado: algo concluído hoje e nada pendente vencendo hoje (atrasadas não contam).
export function isDayClosed(
  tasks: Pick<Task, "status" | "due_date" | "updated_at">[],
  today: string,
  dayOf: (iso: string) => string = localDay,
): boolean {
  const pendingToday = tasks.some(
    t => t.status !== "done" && t.status !== "cancelled" && t.due_date?.slice(0, 10) === today,
  );
  return !pendingToday && tasks.some(t => t.status === "done" && dayOf(t.updated_at) === today);
}
