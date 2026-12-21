"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createProject(data: {
  title: string;
  description?: string;
  color?: string;
  status?: "active" | "paused" | "completed";
  due_date?: string;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { data: existing } = await supabase
    .from("projects")
    .select("order_index")
    .eq("user_id", user.id)
    .order("order_index", { ascending: false })
    .limit(1)
    .single();

  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      user_id: user.id,
      title: data.title.trim(),
      description: data.description?.trim() ?? null,
      color: data.color ?? "#6E7D8B",
      status: data.status ?? "active",
      due_date: data.due_date ?? null,
      order_index: (existing?.order_index ?? -1) + 1,
    })
    .select()
    .single();

  if (error) return { error: error.message };
  revalidatePath("/projects");
  revalidatePath("/dashboard");
  return { project };
}

export async function updateProject(
  id: string,
  data: Partial<{
    title: string;
    description: string | null;
    color: string;
    status: "active" | "paused" | "completed";
    due_date: string | null;
  }>
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { error } = await supabase
    .from("projects")
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/projects");
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { success: true };
}

export async function deleteProject(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Não autenticado" };

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/projects");
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
  return { success: true };
}
