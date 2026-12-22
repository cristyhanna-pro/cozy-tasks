import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, MuralCard } from "@/types/database.types";
import { todayInSaoPaulo } from "@/lib/stock";
import { assignPhotos } from "./assign";
import { isDayClosed, pickPhoto, type MuralPhoto } from "./pick";
import { getPool } from "./pool";

export type RevealedCard = MuralCard & { photo: MuralPhoto };

type Owned = { photo_id: string; theme: string };

/** Inserts one card. Null when there is nothing to add; never throws on a rejected insert. */
async function insertCard(
  db: SupabaseClient<Database>,
  owned: Owned[],
  card: { user_id: string; task_id: string | null; golden: boolean; revealed_on: string },
  choose: (pool: MuralPhoto[]) => MuralPhoto | null | undefined
): Promise<RevealedCard | null> {
  let pool = getPool();
  // Second attempt only when another request took the same photo first.
  for (let attempt = 0; attempt < 2; attempt++) {
    const photo = choose(pool);
    if (!photo) return null;

    // Plain insert: the partial unique indexes reject ON CONFLICT.
    const { data, error } = await db
      .from("mural_cards")
      .insert({ ...card, photo_id: photo.id, theme: photo.theme })
      .select()
      .single();
    if (data) {
      owned.push({ photo_id: photo.id, theme: photo.theme });
      return { ...data, photo };
    }

    const detail = `${error?.message} ${error?.details}`;
    if (error?.code === "23505") {
      if (detail.includes("mural_cards_task_uidx") || detail.includes("mural_cards_golden_uidx")) return null;
      if (detail.includes("photo_id")) {
        pool = pool.filter(p => p.id !== photo.id);
        continue;
      }
    }
    console.error("mural: falha ao inserir carta", error);
    return null;
  }
  return null;
}

/** Reveals the card for a finished task, plus the golden one if it closed the day. */
export async function revealForTask(
  db: SupabaseClient<Database>,
  userId: string,
  taskId: string,
  today: string
): Promise<RevealedCard[]> {
  const cards: RevealedCard[] = [];
  try {
    const { data: owned, error } = await db.from("mural_cards").select("photo_id, theme").eq("user_id", userId);
    if (error || !owned) throw error;

    // Only rows that can affect the check, so old done tasks don't hit the row limit.
    const { data: tasks, error: tasksError } = await db
      .from("tasks")
      .select("id, status, due_date, updated_at")
      .eq("user_id", userId)
      .or(`status.not.in.(done,cancelled),updated_at.gte.${today}T00:00:00-03:00`);

    // Read before inserting: the photo depends on which other tasks are still open.
    const open = (tasks ?? []).filter(t => t.status !== "done" && t.status !== "cancelled").map(t => t.id);
    const candidates = [...new Set([...open, taskId])];
    const ownedIds = new Set(owned.map(o => o.photo_id));
    const card = await insertCard(
      db,
      owned,
      { user_id: userId, task_id: taskId, golden: false, revealed_on: today },
      pool => assignPhotos(pool, ownedIds, candidates).get(taskId)
    );
    if (card) cards.push(card);
    // Thrown only now, so a failed tasks read does not cost the task its card.
    if (tasksError || !tasks) throw tasksError;

    // The server runs in UTC; the user's day is Sao Paulo's.
    if (isDayClosed(tasks, today, iso => todayInSaoPaulo(new Date(iso)))) {
      const golden = await insertCard(
        db,
        owned,
        { user_id: userId, task_id: null, golden: true, revealed_on: today },
        pool => pickPhoto(pool, owned)
      );
      if (golden) cards.push(golden);
    }
  } catch (error) {
    console.error("mural: falha ao revelar carta", error);
  }
  return cards;
}
