"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { format } from "date-fns";
import {
  addDeepFocus,
  addQuickTask,
  completeFocusItem,
  uncompleteFocusItem,
  removeFocusItem,
} from "@/actions/focus";

function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export type FocusItem = {
  id: string;
  user_id: string;
  task_id: string | null;
  date: string;
  type: "deep" | "quick";
  title: string | null;
  order_index: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  tasks?: {
    id: string;
    title: string;
    priority: string;
    status: string;
    description: string | null;
  } | null;
};

export function useDailyFocus(date?: string) {
  const supabase = createClient();
  const d = date ?? todayISO();

  return useQuery<FocusItem[]>({
    queryKey: ["daily_focus", d],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_focus")
        .select("*, tasks(id, title, priority, status, description)")
        .eq("date", d)
        .order("order_index");
      if (error) throw error;
      return (data ?? []) as FocusItem[];
    },
  });
}

export function useAddDeepFocus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, title }: { taskId: string | null; title: string | null }) =>
      addDeepFocus(taskId, title),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily_focus"] }),
  });
}

export function useAddQuickTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (title: string) => addQuickTask(title),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily_focus"] }),
  });
}

export function useCompleteFocusItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      completed ? uncompleteFocusItem(id) : completeFocusItem(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily_focus"] }),
  });
}

export function useRemoveFocusItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeFocusItem(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["daily_focus"] }),
  });
}
