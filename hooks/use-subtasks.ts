"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { createSubtask, updateSubtask, deleteSubtask } from "@/actions/subtasks";
import type { Subtask } from "@/types/database.types";

export function useAllSubtaskCounts() {
  return useQuery({
    queryKey: ["subtask-counts"],
    queryFn: async (): Promise<Record<string, { total: number; done: number }>> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("subtasks")
        .select("task_id, completed");
      if (error) throw error;
      const counts: Record<string, { total: number; done: number }> = {};
      for (const s of data ?? []) {
        if (!counts[s.task_id]) counts[s.task_id] = { total: 0, done: 0 };
        counts[s.task_id].total += 1;
        if (s.completed) counts[s.task_id].done += 1;
      }
      return counts;
    },
  });
}

export function useSubtasks(taskId: string | null) {
  return useQuery({
    queryKey: ["subtasks", taskId],
    queryFn: async (): Promise<Subtask[]> => {
      if (!taskId) return [];
      const supabase = createClient();
      const { data, error } = await supabase
        .from("subtasks")
        .select("*")
        .eq("task_id", taskId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!taskId,
  });
}

export function useCreateSubtask(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (title: string) => createSubtask({ task_id: taskId, title }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["subtasks", taskId] }),
  });
}

export function useUpdateSubtask(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { title?: string; completed?: boolean } }) =>
      updateSubtask(id, data),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ["subtasks", taskId] });
      const prev = qc.getQueryData<Subtask[]>(["subtasks", taskId]);
      qc.setQueryData<Subtask[]>(["subtasks", taskId], (old) =>
        old?.map((s) => (s.id === id ? { ...s, ...data } : s)) ?? []
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["subtasks", taskId], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["subtasks", taskId] }),
  });
}

export function useDeleteSubtask(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSubtask(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["subtasks", taskId] });
      const prev = qc.getQueryData<Subtask[]>(["subtasks", taskId]);
      qc.setQueryData<Subtask[]>(["subtasks", taskId], (old) =>
        old?.filter((s) => s.id !== id) ?? []
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["subtasks", taskId], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["subtasks", taskId] }),
  });
}
