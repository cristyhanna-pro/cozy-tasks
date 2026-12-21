"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { format } from "date-fns";

function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export async function getDailyFocus(date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const d = date ?? todayISO();
  const { data } = await supabase
    .from("daily_focus")
    .select("*, tasks(*)")
    .eq("user_id", user.id)
    .eq("date", d)
    .order("order_index");

  return data ?? [];
}

export async function addDeepFocus(taskId: string | null, title: string | null, date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const d = date ?? todayISO();

  // Enforce max 2 deep focus per day
  const { count } = await supabase
    .from("daily_focus")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("date", d)
    .eq("type", "deep");

  if ((count ?? 0) >= 2) {
    return { error: "Máximo de 2 focos profundos por dia" };
  }

  const { error } = await supabase.from("daily_focus").insert({
    user_id: user.id,
    task_id: taskId,
    title: title,
    date: d,
    type: "deep",
    order_index: count ?? 0,
  });

  revalidatePath("/");
  return { error: error?.message ?? null };
}

export async function addQuickTask(title: string, date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const d = date ?? todayISO();

  const { count } = await supabase
    .from("daily_focus")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("date", d)
    .eq("type", "quick");

  const { error } = await supabase.from("daily_focus").insert({
    user_id: user.id,
    task_id: null,
    title: title,
    date: d,
    type: "quick",
    order_index: count ?? 0,
  });

  revalidatePath("/");
  return { error: error?.message ?? null };
}

export async function completeFocusItem(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("daily_focus")
    .update({ completed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  revalidatePath("/");
}

export async function uncompleteFocusItem(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("daily_focus")
    .update({ completed_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  revalidatePath("/");
}

export async function removeFocusItem(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("daily_focus")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  revalidatePath("/");
}
