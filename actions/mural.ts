"use server";

import { assignPhotos } from "@/lib/mural/assign";
import { createClient } from "@/lib/supabase/server";
import { getPhoto, getPool } from "@/lib/mural/pool";
import type { RevealedCard } from "@/lib/mural/reveal";

export async function getMuralCards(): Promise<{ cards: RevealedCard[]; poolSize: number } | { error: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { data, error } = await supabase
    .from("mural_cards")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return { error: error.message };

  // Cards whose photo left the pool are skipped.
  const cards = data.flatMap((card) => {
    const photo = getPhoto(card.photo_id);
    return photo ? [{ ...card, photo }] : [];
  });
  return { cards, poolSize: getPool().length };
}

export type FeedPhoto = { thumb: string; url: string; color: string; alt: string };

/** Photo per task id: the owned card's, else the one the reveal will pick. */
export async function getFeedPhotos(): Promise<{ photos: Record<string, FeedPhoto> } | { error: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  // One card per pool photo at most, so this stays under the 1000-row limit.
  const [cards, tasks] = await Promise.all([
    supabase.from("mural_cards").select("task_id, photo_id").eq("user_id", user.id),
    supabase.from("tasks").select("id, status").eq("user_id", user.id).not("status", "in", "(done,cancelled)"),
  ]);
  if (cards.error) return { error: cards.error.message };
  if (tasks.error) return { error: tasks.error.message };

  // Same candidates and owned ids as revealForTask, reopened tasks with a card included.
  const assigned = assignPhotos(getPool(), new Set(cards.data.map((c) => c.photo_id)), tasks.data.map((t) => t.id));
  const byTask = new Map(assigned);
  for (const card of cards.data) {
    const photo = card.task_id && getPhoto(card.photo_id);
    if (card.task_id && photo) byTask.set(card.task_id, photo);
    // Card whose photo left the pool: no preview, its reveal adds no new card.
    else if (card.task_id) byTask.delete(card.task_id);
  }

  const photos: Record<string, FeedPhoto> = {};
  for (const [taskId, { thumb, url, color, alt }] of byTask) photos[taskId] = { thumb, url, color, alt };
  return { photos };
}
