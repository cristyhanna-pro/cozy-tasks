"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { format } from "date-fns";

function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export async function getBodyLog(date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const d = date ?? todayISO();
  const { data } = await supabase
    .from("body_logs")
    .select("*")
    .eq("user_id", user.id)
    .eq("date", d)
    .single();

  return data ?? null;
}

export async function upsertBodyLog(
  date: string,
  update: {
    water_cups?: number;
    electrolytes_done?: boolean;
    meal_window_closed_at?: string | null;
    energy_level?: number | null;
  }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("body_logs").upsert(
    {
      user_id: user.id,
      date,
      ...update,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,date" }
  );

  revalidatePath("/");
}

export async function incrementWater(date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const d = date ?? todayISO();

  // Get current log
  const { data: existing } = await supabase
    .from("body_logs")
    .select("water_cups")
    .eq("user_id", user.id)
    .eq("date", d)
    .single();

  const current = existing?.water_cups ?? 0;
  const next = Math.min(current + 1, 12);

  await supabase.from("body_logs").upsert(
    { user_id: user.id, date: d, water_cups: next, updated_at: new Date().toISOString() },
    { onConflict: "user_id,date" }
  );

  revalidatePath("/");
}

export async function decrementWater(date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const d = date ?? todayISO();

  const { data: existing } = await supabase
    .from("body_logs")
    .select("water_cups")
    .eq("user_id", user.id)
    .eq("date", d)
    .single();

  const current = existing?.water_cups ?? 0;
  const next = Math.max(current - 1, 0);

  await supabase.from("body_logs").upsert(
    { user_id: user.id, date: d, water_cups: next, updated_at: new Date().toISOString() },
    { onConflict: "user_id,date" }
  );

  revalidatePath("/");
}

export async function toggleElectrolytes(date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const d = date ?? todayISO();

  const { data: existing } = await supabase
    .from("body_logs")
    .select("electrolytes_done")
    .eq("user_id", user.id)
    .eq("date", d)
    .single();

  const current = existing?.electrolytes_done ?? false;

  await supabase.from("body_logs").upsert(
    { user_id: user.id, date: d, electrolytes_done: !current, updated_at: new Date().toISOString() },
    { onConflict: "user_id,date" }
  );

  revalidatePath("/");
}

export async function toggleMealWindow(date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const d = date ?? todayISO();

  const { data: existing } = await supabase
    .from("body_logs")
    .select("meal_window_closed_at")
    .eq("user_id", user.id)
    .eq("date", d)
    .single();

  const isClosed = !!existing?.meal_window_closed_at;

  await supabase.from("body_logs").upsert(
    {
      user_id: user.id,
      date: d,
      meal_window_closed_at: isClosed ? null : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,date" }
  );

  revalidatePath("/");
}

export async function setEnergyLevel(level: number, date?: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const d = date ?? todayISO();

  await supabase.from("body_logs").upsert(
    { user_id: user.id, date: d, energy_level: level, updated_at: new Date().toISOString() },
    { onConflict: "user_id,date" }
  );

  revalidatePath("/");
}
