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

async function getCalendarContext() {
  const supabase = await createClient();
  const [{ data: { user } }, { data: { session } }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getSession(),
  ]);

  if (!user) return null;

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("google_calendar_enabled, google_calendar_id")
    .eq("id", user.id)
    .single();

  return {
    supabase,
    user,
    providerToken: session?.provider_token ?? null,
    calendarEnabled: profile?.google_calendar_enabled ?? false,
    calendarId: profile?.google_calendar_id ?? "primary",
  };
}

export async function createTask(data: unknown) {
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
    })
    .select()
    .single();

  if (error) return { error: error.message };

  // Sync to Google Calendar if enabled and task has a due date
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
  revalidatePath("/kanban");
  return { task };
}

export async function updateTask(id: string, data: unknown) {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };
  const { supabase, user, providerToken, calendarEnabled, calendarId } = ctx;

  const parsed = taskSchema.partial().safeParse(data);
  if (!parsed.success) return { error: "Dados inválidos" };

  const { data: task, error } = await supabase
    .from("tasks")
    .update({
      ...(parsed.data.title !== undefined && { title: parsed.data.title }),
      ...(parsed.data.description !== undefined && { description: parsed.data.description ?? null }),
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
      ...(parsed.data.priority !== undefined && { priority: parsed.data.priority }),
      ...(parsed.data.due_date !== undefined && { due_date: parsed.data.due_date ?? null }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return { error: error.message };

  // Sync calendar event if enabled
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
  revalidatePath("/kanban");
  return { task };
}

export async function deleteTask(id: string) {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };
  const { supabase, user, providerToken, calendarEnabled, calendarId } = ctx;

  // Fetch task first to get google_event_id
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

  // Remove calendar event if it exists
  if (calendarEnabled && providerToken && task?.google_event_id) {
    await deleteCalendarEvent(providerToken, task.google_event_id, calendarId);
  }

  revalidatePath("/tasks");
  revalidatePath("/kanban");
  return { success: true };
}

export async function toggleTaskStatus(id: string, done: boolean) {
  return updateTask(id, { status: done ? "done" : "todo" });
}
