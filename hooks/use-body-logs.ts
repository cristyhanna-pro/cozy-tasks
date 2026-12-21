"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { format } from "date-fns";
import {
  incrementWater,
  decrementWater,
  toggleElectrolytes,
  toggleMealWindow,
  setEnergyLevel,
} from "@/actions/body-logs";

function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export type BodyLog = {
  id: string;
  user_id: string;
  date: string;
  water_cups: number;
  electrolytes_done: boolean;
  meal_window_closed_at: string | null;
  energy_level: number | null;
  created_at: string;
  updated_at: string;
};

export function useBodyLog(date?: string) {
  const supabase = createClient();
  const d = date ?? todayISO();

  return useQuery<BodyLog | null>({
    queryKey: ["body_log", d],
    queryFn: async () => {
      const { data } = await supabase
        .from("body_logs")
        .select("*")
        .eq("date", d)
        .single();
      return (data as BodyLog) ?? null;
    },
  });
}

export function useIncrementWater() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => incrementWater(),
    onMutate: async () => {
      const key = ["body_log", todayISO()];
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<BodyLog | null>(key);
      qc.setQueryData(key, (old: BodyLog | null) =>
        old ? { ...old, water_cups: Math.min((old.water_cups ?? 0) + 1, 12) } : old
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev !== undefined) qc.setQueryData(["body_log", todayISO()], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["body_log"] }),
  });
}

export function useDecrementWater() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => decrementWater(),
    onMutate: async () => {
      const key = ["body_log", todayISO()];
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<BodyLog | null>(key);
      qc.setQueryData(key, (old: BodyLog | null) =>
        old ? { ...old, water_cups: Math.max((old.water_cups ?? 0) - 1, 0) } : old
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev !== undefined) qc.setQueryData(["body_log", todayISO()], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["body_log"] }),
  });
}

export function useToggleElectrolytes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => toggleElectrolytes(),
    onMutate: async () => {
      const key = ["body_log", todayISO()];
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<BodyLog | null>(key);
      qc.setQueryData(key, (old: BodyLog | null) =>
        old ? { ...old, electrolytes_done: !old.electrolytes_done } : old
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev !== undefined) qc.setQueryData(["body_log", todayISO()], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["body_log"] }),
  });
}

export function useToggleMealWindow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => toggleMealWindow(),
    onSettled: () => qc.invalidateQueries({ queryKey: ["body_log"] }),
  });
}

export function useSetEnergyLevel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (level: number) => setEnergyLevel(level),
    onSettled: () => qc.invalidateQueries({ queryKey: ["body_log"] }),
  });
}
