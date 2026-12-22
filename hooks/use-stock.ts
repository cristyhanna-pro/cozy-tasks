"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import {
  createStockItem,
  updateStockItem,
  deleteStockItem,
  markRestocked,
  markEmpty,
  countStock,
} from "@/actions/stock";
import { localToday } from "@/lib/stock";
import type { StockItem, StockEvent } from "@/types/database.types";
import type { StockItemFormValues } from "@/lib/validations/stock";

/** Turns an action's `{ error }` into a thrown Error so the mutation fails and the UI can show it. */
function unwrap<T extends object>(res: T | { error: string }): T {
  if ("error" in res) throw new Error(res.error);
  return res;
}

export function useStock() {
  return useQuery({
    queryKey: ["stock"],
    queryFn: async (): Promise<StockItem[]> => {
      const supabase = createClient();
      const { data, error } = await supabase.from("stock_items").select("*").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useStockEvents(itemId: string | null) {
  return useQuery({
    queryKey: ["stock-events", itemId],
    enabled: !!itemId,
    queryFn: async (): Promise<StockEvent[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("stock_events")
        .select("*")
        .eq("item_id", itemId!)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

function useStockMutation<V, R extends object>(fn: (vars: V) => Promise<R | { error: string }>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: V) => unwrap(await fn(vars)),
    // Returning the refetch keeps isPending true until fresh data lands, so buttons can't be re-tapped on stale values.
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ["stock"] }),
        qc.invalidateQueries({ queryKey: ["stock-events"] }),
        qc.invalidateQueries({ queryKey: ["tasks"] }),
        qc.invalidateQueries({ queryKey: ["mural"] }), // restock can reveal a card
      ]),
  });
}

export const useCreateStockItem = () =>
  useStockMutation((values: StockItemFormValues) => createStockItem(values, localToday()));

export const useUpdateStockItem = () =>
  useStockMutation(({ id, data }: { id: string; data: Partial<StockItemFormValues> }) =>
    updateStockItem(id, data, localToday())
  );

export const useDeleteStockItem = () => useStockMutation((id: string) => deleteStockItem(id));

export const useMarkRestocked = () =>
  useStockMutation(({ id, bought }: { id: string; bought: number }) => markRestocked(id, bought, localToday()));

export const useMarkEmpty = () => useStockMutation((id: string) => markEmpty(id, localToday()));

export const useCountStock = () =>
  useStockMutation(({ id, quantity }: { id: string; quantity: number }) => countStock(id, quantity, localToday()));
