"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getGoalsState, saveMonthReport, setMonthGoals, toggleGoalCheck, type GoalsState } from "@/actions/goals";
import { localToday } from "@/lib/stock";
import type { GoalReport } from "@/lib/validations/goals";

const KEY = ["goals"];

/** Turns an action's `{ error }` into a thrown Error so the query/mutation fails and the UI can show it. */
function unwrap<T extends object>(res: T | { error: string }): T {
  if ("error" in res) throw new Error(res.error);
  return res;
}

export function useGoals() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => unwrap(await getGoalsState()),
  });
}

export function useSetMonthGoals() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (goals: string[]) => unwrap(await setMonthGoals(localToday(), goals)),
    // onSettled: "already chosen" means the cache is stale too.
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

type Toggle = { day: string; goalIndex: number; done: boolean };

export function useToggleGoalCheck() {
  const qc = useQueryClient();
  // Adds or removes only this mark, so rolling one back keeps other in-flight taps.
  const apply = ({ day, goalIndex, done }: Toggle) =>
    qc.setQueryData<GoalsState>(KEY, (state) => {
      if (!state) return state;
      const checks = state.checks.filter((c) => c.day !== day || c.goal_index !== goalIndex);
      if (done) checks.push({ day, goal_index: goalIndex });
      return { ...state, checks };
    });

  return useMutation({
    mutationKey: KEY,
    mutationFn: async ({ day, goalIndex, done }: Toggle) => unwrap(await toggleGoalCheck(day, goalIndex, done)),
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: KEY });
      apply(vars);
    },
    onError: (_error, vars) => apply({ ...vars, done: !vars.done }),
    // Refetch only after the last pending tap, so an earlier one can't overwrite a later optimistic mark.
    onSettled: () => {
      if (qc.isMutating({ mutationKey: KEY }) === 1) return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useSaveMonthReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ month, report }: { month: string; report: GoalReport }) =>
      unwrap(await saveMonthReport(month, report, localToday())),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
