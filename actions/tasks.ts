"use server";

import { createClient } from "@/lib/supabase/server";
import { taskSchema } from "@/lib/validations/task";
import { revalidatePath } from "next/cache";
import {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} from "@/lib/google/calendar";
import { getCalendarContext } from "@/lib/google/session";
import { revealForTask, type RevealedCard } from "@/lib/mural/reveal";
import { todayInSaoPaulo } from "@/lib/stock";
import { dateSchema } from "@/lib/validations/stock";
import type { Task } from "@/types/database.types";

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

export async function updateTask(id: string, data: unknown, today?: string) {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };
  const { supabase, user, providerToken, calendarEnabled, calendarId } = ctx;

  const parsed = taskSchema.partial().safeParse(data);
  if (!parsed.success) return { error: "Dados inválidos" };

  const extra = data as Record<string, unknown>;

  // The edit form re-sends the current status, so only a real transition into done reveals a card.
  let becameDone = false;
  if (parsed.data.status === "done") {
    const { data: prev } = await supabase
      .from("tasks")
      .select("status")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    becameDone = !!prev && prev.status !== "done";
  }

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

  let cards: RevealedCard[] = [];
  if (becameDone) {
    const day = dateSchema.safeParse(today).success ? today! : todayInSaoPaulo();
    cards = await revealForTask(supabase, user.id, id, day);
    revalidatePath("/mural");
  }
  return { task, cards };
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

export async function completeTask(id: string, today?: string) {
  return updateTask(id, { status: "done" }, today);
}
