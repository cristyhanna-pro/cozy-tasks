"use server";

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
