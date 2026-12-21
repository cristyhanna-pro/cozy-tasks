"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import {
  createCalendarEvent,
} from "@/lib/google/calendar";
import type { Task } from "@/types/database.types";

export async function getProfile() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { data: profile, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) return { error: error.message };
  return { profile, user };
}

async function getGoogleToken(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.provider_token) return session.provider_token;

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("google_refresh_token")
    .eq("id", userId)
    .single();

  if (!profile?.google_refresh_token) return null;

  const clientId     = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: profile.google_refresh_token,
        grant_type: "refresh_token",
      }).toString(),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json() as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

export async function checkCalendarStatus() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { authenticated: false, enabled: false, hasToken: false };

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("google_calendar_enabled, google_refresh_token")
    .eq("id", user.id)
    .single();

  const hasRefreshToken = !!profile?.google_refresh_token;
  const hasClientCreds  = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const { data: { session } } = await supabase.auth.getSession();
  const hasToken = !!session?.provider_token || (hasRefreshToken && hasClientCreds);

  return {
    authenticated: true,
    enabled: profile?.google_calendar_enabled ?? false,
    hasToken,
    hasRefreshToken,
    hasClientCreds,
  };
}

export async function syncAllTasksToCalendar(): Promise<{ success?: boolean; synced?: number; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const token = await getGoogleToken(user.id);
  if (!token) return { error: "no_token" };

  const { data: tasks } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", user.id)
    .not("due_date", "is", null)
    .is("google_event_id", null)
    .neq("status", "cancelled");

  if (!tasks?.length) return { success: true, synced: 0 };

  let synced = 0;
  for (const task of tasks) {
    const eventId = await createCalendarEvent(token, task as Task, "primary");
    if (eventId) {
      await supabase.from("tasks").update({ google_event_id: eventId }).eq("id", task.id);
      synced++;
    }
  }

  return { success: true, synced };
}

export async function toggleCalendarSync(enabled: boolean) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { error } = await supabase
    .from("user_profiles")
    .update({
      google_calendar_enabled: enabled,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { error: error.message };

  // Ao ativar, sincroniza as tarefas existentes automaticamente
  if (enabled) {
    await syncAllTasksToCalendar();
  }

  revalidatePath("/settings");
  return { success: true };
}

export async function updateDisplayName(displayName: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const trimmed = displayName.trim();
  if (!trimmed) return { error: "Nome inválido" };
  if (trimmed.length > 100) return { error: "Nome muito longo (máx. 100 caracteres)" };

  const { error } = await supabase
    .from("user_profiles")
    .update({
      display_name: trimmed,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/settings");
  return { success: true };
}
