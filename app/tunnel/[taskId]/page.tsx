import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { TunnelView } from "@/components/tunnel/tunnel-view";
import type { Task } from "@/types/database.types";

export const instant = false;

interface PageProps {
  params: Promise<{ taskId: string }>;
}

type FocusWithTask = {
  id: string;
  task_id: string | null;
  tasks: Task | null;
};

export default async function TunnelPage({ params }: PageProps) {
  const { taskId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Try as task first
  const { data: task } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .single();

  if (!task) {
    // Try as focus_item — get the linked task
    const { data: raw } = await supabase
      .from("daily_focus")
      .select("id, task_id, tasks(*)")
      .eq("id", taskId)
      .eq("user_id", user.id)
      .single();

    const focusItem = raw as unknown as FocusWithTask | null;
    if (!focusItem?.tasks) return notFound();

    return <TunnelView task={focusItem.tasks} focusItemId={focusItem.id} />;
  }

  return <TunnelView task={task} />;
}
