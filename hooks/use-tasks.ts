"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { createTask, updateTask, deleteTask } from "@/actions/tasks";
import type { Task } from "@/types/database.types";
import type { TaskFormValues } from "@/lib/validations/task";
import { localToday } from "@/lib/stock";
import { useRevealStore } from "@/lib/mural/reveal-store";

type TaskUpdateData = Partial<TaskFormValues> & {
  project_id?: string | null;
  recurrence?: Task["recurrence"];
};

export function useTasks() {
  return useQuery({
    queryKey: ["tasks"],
    queryFn: async (): Promise<Task[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ values, kanbanColumnId }: { values: TaskFormValues; kanbanColumnId?: string }) =>
      createTask(values, kanbanColumnId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["kanban-tasks"] });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["mural", "feed"] }),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TaskUpdateData }) =>
      updateTask(id, data, localToday()),
    onSuccess: (res) => {
      if ("cards" in res && res.cards?.length) {
        useRevealStore.getState().push(res.cards);
        qc.invalidateQueries({ queryKey: ["mural"] });
      }
    },
    onMutate: async ({ id, data }: { id: string; data: TaskUpdateData }) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const prev = qc.getQueryData<Task[]>(["tasks"]);
      qc.setQueryData<Task[]>(["tasks"], (old) =>
        // updated_at doubles as the completion date for the dashboard counters
        old?.map((t) => (t.id === id ? { ...t, ...data, updated_at: new Date().toISOString() } : t)) ?? []
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["tasks"], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["mural", "feed"] });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ["tasks"] });
      const prev = qc.getQueryData<Task[]>(["tasks"]);
      qc.setQueryData<Task[]>(["tasks"], (old) =>
        old?.filter((t) => t.id !== id) ?? []
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["tasks"], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["mural", "feed"] });
    },
  });
}
