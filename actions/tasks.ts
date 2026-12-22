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
import { nextDueDate } from "@/lib/recurrence";
import type { Task } from "@/types/database.types";

export async function createTask(data: unknown, kanbanColumnId?: string) {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };
  const { supabase, user, providerToken, calendarEnabled, calendarId } = ctx;

  const parsed = taskSchema.safeParse(data);
  if (!parsed.success) return { error: "Dados inválidos" };

  const extra = data as Record<string, unknown>;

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
      ...("project_id" in extra && { project_id: (extra.project_id as string | null) ?? null }),
      ...("recurrence" in extra && { recurrence: (extra.recurrence as Task["recurrence"]) ?? null }),
      ...("recurrence_interval" in extra && { recurrence_interval: (extra.recurrence_interval as number | null) ?? null }),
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
    if (task?.recurrence) await createNextOccurrence(supabase, user.id, task as Task, day);
  }
  return { task, cards };
}

// Not exported: every export of a "use server" file is a public endpoint.
async function createNextOccurrence(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  task: Task,
  today: string,
) {
  try {
    const due_date = nextDueDate(task.due_date, task.recurrence!, task.recurrence_interval, today);

    // Undoing and completing again must not duplicate the next one.
    const { data: existing, error } = await supabase
      .from("tasks")
      .select("id")
      .eq("user_id", userId)
      .eq("title", task.title)
      .eq("recurrence", task.recurrence!)
      .eq("due_date", due_date)
      .neq("status", "cancelled")
      .limit(1);
    if (error) throw new Error(error.message);
    if (existing?.length) return;

    const created = await createTask({
      title: task.title,
      description: task.description ?? undefined,
      status: "todo",
      priority: task.priority,
      category: task.category ?? "outros",
      due_date,
      project_id: task.project_id,
      recurrence: task.recurrence,
      recurrence_interval: task.recurrence_interval,
    });
    if (created.error) throw new Error(created.error);
  } catch (e) {
    console.error("Falha ao criar a próxima tarefa recorrente", e);
  }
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
