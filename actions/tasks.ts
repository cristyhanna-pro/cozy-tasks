"use server";

import { createClient } from "@/lib/supabase/server";
import { taskSchema } from "@/lib/validations/task";
import { revalidatePath } from "next/cache";
import {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} from "@/lib/google/calendar";
import type { Task } from "@/types/database.types";

async function refreshGoogleAccessToken(refreshToken: string): Promise<string | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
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

async function getCalendarContext() {
  const supabase = await createClient();
  const [{ data: { user } }, { data: { session } }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getSession(),
  ]);

  if (!user) return null;

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("google_calendar_enabled, google_refresh_token")
    .eq("id", user.id)
    .single();

  // Fresh session has provider_token; after expiry use the stored refresh token
  let providerToken = session?.provider_token ?? null;

  if (!providerToken && profile?.google_refresh_token) {
    providerToken = await refreshGoogleAccessToken(profile.google_refresh_token);
  }

  return {
    supabase,
    user,
    providerToken,
    calendarEnabled: profile?.google_calendar_enabled ?? false,
    calendarId: "primary",
  };
}

export async function createTask(data: unknown, kanbanColumnId?: string) {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };
  const { supabase, user, providerToken, calendarEnabled, calendarId } = ctx;

  const parsed = taskSchema.safeParse(data);
  if (!parsed.success) return { error: "Dados inválidos" };

  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      status: parsed.data.status,
      priority: parsed.data.priority,
      due_date: parsed.data.due_date ?? null,
      category: parsed.data.category ?? "outros",
      kanban_column_id: kanbanColumnId ?? null,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  if (calendarEnabled && providerToken && task.due_date) {
    const eventId = await createCalendarEvent(providerToken, task as Task, calendarId);
    if (eventId) {
      await supabase
        .from("tasks")
        .update({ google_event_id: eventId })
        .eq("id", task.id);
    }
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  return { task };
}

export async function updateTask(id: string, data: unknown) {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };
  const { supabase, user, providerToken, calendarEnabled, calendarId } = ctx;

  const parsed = taskSchema.partial().safeParse(data);
  if (!parsed.success) return { error: "Dados inválidos" };

  const extra = data as Record<string, unknown>;

  const { data: task, error } = await supabase
    .from("tasks")
    .update({
      ...(parsed.data.title !== undefined && { title: parsed.data.title }),
      ...(parsed.data.description !== undefined && { description: parsed.data.description ?? null }),
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      ...(parsed.data.priority !== undefined && { priority: parsed.data.priority }),
      ...(parsed.data.due_date !== undefined && { due_date: parsed.data.due_date ?? null }),
      ...(parsed.data.category !== undefined && { category: parsed.data.category }),
      ...("project_id" in extra && { project_id: (extra.project_id as string | null) ?? null }),
      ...("recurrence" in extra && { recurrence: (extra.recurrence as "daily" | "weekly" | "monthly" | "custom" | null) ?? null }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return { error: error.message };

  if (calendarEnabled && providerToken && task) {
    const typedTask = task as Task;
    if (typedTask.google_event_id && typedTask.due_date) {
      await updateCalendarEvent(providerToken, typedTask.google_event_id, typedTask, calendarId);
    } else if (!typedTask.google_event_id && typedTask.due_date) {
      const eventId = await createCalendarEvent(providerToken, typedTask, calendarId);
      if (eventId) {
        await supabase.from("tasks").update({ google_event_id: eventId }).eq("id", id);
      }
    } else if (typedTask.google_event_id && !typedTask.due_date) {
      await deleteCalendarEvent(providerToken, typedTask.google_event_id, calendarId);
      await supabase.from("tasks").update({ google_event_id: null }).eq("id", id);
    }
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  return { task };
}

export async function deleteTask(id: string) {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };
  const { supabase, user, providerToken, calendarEnabled, calendarId } = ctx;

  const { data: task } = await supabase
    .from("tasks")
    .select("google_event_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  if (calendarEnabled && providerToken && task?.google_event_id) {
    await deleteCalendarEvent(providerToken, task.google_event_id, calendarId);
  }

  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  return { success: true };
}

export async function toggleTaskStatus(id: string, done: boolean) {
  return updateTask(id, { status: done ? "done" : "todo" });
}

export async function completeTask(id: string) {
  return updateTask(id, { status: "done" });
}
