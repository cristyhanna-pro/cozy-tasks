"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { error: string };

const endpointSchema = z.url({ protocol: /^https$/ }).max(2048);
const subscriptionSchema = z.object({
  endpoint: endpointSchema,
  keys: z.object({
    p256dh: z.string().min(1).max(512),
    auth: z.string().min(1).max(512),
  }),
});

async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function savePushSubscription(sub: unknown): Promise<Result> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Não autenticado" };

  const parsed = subscriptionSchema.safeParse(sub);
  if (!parsed.success) return { error: "Dados inválidos" };
  const { endpoint, keys } = parsed.data;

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

  const parsed = endpointSchema.safeParse(endpoint);
  if (!parsed.success) return { error: "Dados inválidos" };

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", parsed.data)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  return { ok: true };
}
