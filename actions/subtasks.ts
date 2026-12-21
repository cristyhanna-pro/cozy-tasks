"use server";

import { createClient } from "@/lib/supabase/server";

export async function createSubtask(data: { task_id: string; title: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { data: existing } = await supabase
    .from("subtasks")
    .select("order_index")
    .eq("task_id", data.task_id)
    .order("order_index", { ascending: false })
    .limit(1)
    .single();

  const { data: subtask, error } = await supabase
    .from("subtasks")
    .insert({
      task_id: data.task_id,
      user_id: user.id,
      title: data.title.trim(),
      order_index: (existing?.order_index ?? -1) + 1,
    })
    .select()
    .single();

  if (error) return { error: error.message };
  return { subtask };
}

export async function updateSubtask(id: string, data: { title?: string; completed?: boolean }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { error } = await supabase
    .from("subtasks")
    .update(data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}

export async function deleteSubtask(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { error } = await supabase
    .from("subtasks")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  return { success: true };
}
