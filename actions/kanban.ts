"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const columnSchema = z.object({
  name: z.string().min(1).max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida").optional(),
});

export async function createColumn(data: { name: string; color?: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const parsed = columnSchema.safeParse(data);
  if (!parsed.success) return { error: "Dados inválidos" };

  const { data: existing } = await supabase
    .from("kanban_columns")
    .select("order_index")
    .eq("user_id", user.id)
    .order("order_index", { ascending: false })
    .limit(1)
    .single();

  const nextIndex = existing ? existing.order_index + 1 : 0;

  const { data: column, error } = await supabase
    .from("kanban_columns")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      color: parsed.data.color ?? "#2E4475",
      order_index: nextIndex,
    })
    .select()
    .single();

  if (error) return { error: error.message };

  revalidatePath("/kanban");
  return { column };
}

const updateColumnSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida").optional(),
});

export async function updateColumn(id: string, data: { name?: string; color?: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const parsed = updateColumnSchema.safeParse(data);
  if (!parsed.success) return { error: "Dados inválidos" };

  const { data: column, error } = await supabase
    .from("kanban_columns")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return { error: error.message };

  revalidatePath("/kanban");
  return { column };
}

export async function deleteColumn(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  await supabase
    .from("tasks")
    .update({ kanban_column_id: null })
    .eq("kanban_column_id", id)
    .eq("user_id", user.id);

  const { error } = await supabase
    .from("kanban_columns")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/kanban");
  return { success: true };
}

export async function reorderColumns(updates: { id: string; order_index: number }[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  await Promise.all(
    updates.map(({ id, order_index }) =>
      supabase
        .from("kanban_columns")
        .update({ order_index })
        .eq("id", id)
        .eq("user_id", user.id)
    )
  );

  revalidatePath("/kanban");
  return { success: true };
}

export async function moveTask(taskId: string, columnId: string | null, orderIndex: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { error } = await supabase
    .from("tasks")
    .update({
      kanban_column_id: columnId,
      order_index: orderIndex,
      updated_at: new Date().toISOString(),
    })
    .eq("id", taskId)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/kanban");
  revalidatePath("/tasks");
  return { success: true };
}
