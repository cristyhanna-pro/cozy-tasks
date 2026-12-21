"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { pushSubscriptionSchema } from "@/lib/validations/push";

type Result = { ok: true } | { error: string };

const MAX_SUBSCRIPTIONS = 10;

async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function savePushSubscription(sub: unknown): Promise<Result> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Não autenticado" };

  const parsed = pushSubscriptionSchema.safeParse(sub);
  if (!parsed.success) return { error: "Dados inválidos" };
  const { endpoint, keys } = parsed.data;

  // Re-saving an endpoint the user already has does not count toward the cap.
  const { count, error: countError } = await supabase
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .neq("endpoint", endpoint);
  if (countError) return { error: countError.message };
  if ((count ?? 0) >= MAX_SUBSCRIPTIONS) {
    return { error: `Limite de ${MAX_SUBSCRIPTIONS} aparelhos com avisos. Desative em outro aparelho primeiro.` };
  }

  // shortcut: endpoint is globally unique, so a browser already registered by another
  // account is blocked by RLS (fine for a single-user app); upgrade to a per-user unique key if accounts share devices.
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ user_id: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: "endpoint" });

  if (error) {
    if (error.code === "42501") return { error: "Este navegador já recebe avisos de outra conta." };
    return { error: error.message };
  }
  return { ok: true };
}

export async function deletePushSubscription(endpoint: unknown): Promise<Result> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Não autenticado" };

  // Plain string: delete is only a user-scoped filter, so turning off never fails on an unlisted host.
  const parsed = z.string().min(1).max(2048).safeParse(endpoint);
  if (!parsed.success) return { error: "Dados inválidos" };

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", parsed.data)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  return { ok: true };
}
