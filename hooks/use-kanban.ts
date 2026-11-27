"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import {
  createColumn,
  updateColumn,
  deleteColumn,
  reorderColumns,
  moveTask,
} from "@/actions/kanban";
import type { KanbanColumn, Task } from "@/types/database.types";

export function useKanbanColumns() {
  return useQuery({
    queryKey: ["kanban-columns"],
    queryFn: async (): Promise<KanbanColumn[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("kanban_columns")
        .select("*")
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useKanbanTasks() {
  return useQuery({
    queryKey: ["kanban-tasks"],
    queryFn: async (): Promise<Task[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("order_index", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateColumn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; color?: string }) => createColumn(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["kanban-columns"] }),
  });
}

export function useUpdateColumn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; color?: string } }) =>
      updateColumn(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["kanban-columns"] }),
  });
}

export function useDeleteColumn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteColumn(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["kanban-columns"] });
      qc.invalidateQueries({ queryKey: ["kanban-tasks"] });
    },
  });
}

export function useReorderColumns() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: { id: string; order_index: number }[]) => reorderColumns(updates),
    onMutate: async (updates) => {
      await qc.cancelQueries({ queryKey: ["kanban-columns"] });
      const prev = qc.getQueryData<KanbanColumn[]>(["kanban-columns"]);
      qc.setQueryData<KanbanColumn[]>(["kanban-columns"], (old) => {
        if (!old) return old;
        const map = new Map(updates.map(u => [u.id, u.order_index]));
        return [...old].sort((a, b) => (map.get(a.id) ?? a.order_index) - (map.get(b.id) ?? b.order_index));
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["kanban-columns"], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["kanban-columns"] }),
  });
}

export function useMoveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, columnId, orderIndex }: { taskId: string; columnId: string | null; orderIndex: number }) =>
      moveTask(taskId, columnId, orderIndex),
    onMutate: async ({ taskId, columnId, orderIndex }) => {
      await qc.cancelQueries({ queryKey: ["kanban-tasks"] });
      const prev = qc.getQueryData<Task[]>(["kanban-tasks"]);
      qc.setQueryData<Task[]>(["kanban-tasks"], (old) =>
        old?.map((t) => t.id === taskId ? { ...t, kanban_column_id: columnId, order_index: orderIndex } : t) ?? []
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(["kanban-tasks"], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["kanban-tasks"] }),
  });
}
