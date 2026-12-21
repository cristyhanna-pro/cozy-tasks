import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, StockItem, Task } from "@/types/database.types";
import { createCalendarEvent } from "@/lib/google/calendar";

export type CalendarAccess = { token: string | null; enabled: boolean };

/** Creates the "Comprar X" task and claims the item. Returns task id, or null if already claimed/failed. */
export async function createBuyTaskForItem(
  db: SupabaseClient<Database>,
  item: StockItem,
  dueDate: string,
  calendar: CalendarAccess
): Promise<string | null> {
  const { data: task, error } = await db
    .from("tasks")
    .insert({
      user_id: item.user_id,
      title: `Comprar ${item.name}`,
      category: "domestico",
      priority: "medium",
      status: "todo",
      due_date: dueDate,
    })
    .select()
    .single();
  if (error || !task) return null;

  // Atomic claim: only one concurrent run wins.
  const { data: claimed, error: claimError } = await db
    .from("stock_items")
    .update({ buy_task_id: task.id })
    .eq("id", item.id)
    .is("buy_task_id", null)
    .select("id");
  if (claimError || !claimed || claimed.length === 0) {
    await db.from("tasks").delete().eq("id", task.id);
    return null;
  }

  if (calendar.enabled && calendar.token) {
    const eventId = await createCalendarEvent(calendar.token, task as Task);
    if (eventId) await db.from("tasks").update({ google_event_id: eventId }).eq("id", task.id);
  }
  return task.id;
}
