"use server";

import { revalidatePath } from "next/cache";
import { getCalendarContext } from "@/lib/google/session";
import { createBuyTaskForItem } from "@/lib/stock-tasks";
import { isOwnStockPhotoPath, STOCK_PHOTO_BUCKET } from "@/lib/stock-photos";
import {
  buyTaskDueDate,
  learnedDaysPerUnit,
  needsBuyTask,
  observedDaysPerUnit,
  remainingUnits,
} from "@/lib/stock";
import {
  boughtSchema,
  countSchema,
  dateSchema,
  stockItemSchema,
  stockItemUpdateSchema,
  type StockItemFormValues,
} from "@/lib/validations/stock";
import { deleteTask, updateTask } from "@/actions/tasks";
import type { Database, StockItem } from "@/types/database.types";

type Ctx = NonNullable<Awaited<ReturnType<typeof getCalendarContext>>>;
type StockUpdate = Database["public"]["Tables"]["stock_items"]["Update"];
type Result = { item: StockItem } | { error: string };

const INVALID = { error: "Dados inválidos" };
const NOT_FOUND = { error: "Item não encontrado" };
const NO_PHOTO = { error: "Foto obrigatória" };

function revalidate(withTasks = false) {
  revalidatePath("/estoque");
  revalidatePath("/dashboard");
  if (withTasks) revalidatePath("/tasks");
}

async function loadItem(ctx: Ctx, id: string): Promise<StockItem | null> {
  const { data } = await ctx.supabase
    .from("stock_items")
    .select("*")
    .eq("id", id)
    .eq("user_id", ctx.user.id)
    .single();
  return data;
}

/** Best effort: a leftover object in the private bucket is acceptable. */
async function removePhoto(ctx: Ctx, path: string) {
  try {
    await ctx.supabase.storage.from(STOCK_PHOTO_BUCKET).remove([path]);
  } catch {
    // The DB write already succeeded; its result must not depend on Storage.
  }
}

/** Creates the buy task when the item is low and has none. Returns the item with buy_task_id set. */
async function ensureBuyTask(ctx: Ctx, item: StockItem, today: string, dueToday = false): Promise<StockItem> {
  if (!needsBuyTask(item, today)) return item;
  const taskId = await createBuyTaskForItem(
    ctx.supabase,
    item,
    dueToday ? today : buyTaskDueDate(item, today),
    { token: ctx.providerToken, enabled: ctx.calendarEnabled }
  );
  return taskId ? { ...item, buy_task_id: taskId } : item;
}

/** Records a "acabou"/"contagem" event, learns days_per_unit and returns the fields to update on the item. */
async function recordCount(
  ctx: Ctx,
  item: StockItem,
  type: "acabou" | "contagem",
  real: number,
  today: string,
  learn = true
): Promise<{ quantity: number; last_counted_on: string; days_per_unit?: number } | { error: string }> {
  const obs = learn ? observedDaysPerUnit(item.quantity, real, item.last_counted_on, today) : null;
  const { error } = await ctx.supabase.from("stock_events").insert({
    user_id: ctx.user.id,
    item_id: item.id,
    type,
    quantity: real,
    observed_days_per_unit: obs,
    occurred_on: today,
  });
  if (error) return { error: error.message };

  const update: { quantity: number; last_counted_on: string; days_per_unit?: number } = {
    quantity: real,
    last_counted_on: today,
  };
  if (obs !== null) {
    // Event is already inserted, so the new observation is included.
    const { data: rows } = await ctx.supabase
      .from("stock_events")
      .select("observed_days_per_unit")
      .eq("item_id", item.id)
      .eq("user_id", ctx.user.id)
      .not("observed_days_per_unit", "is", null)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(3);
    const values = (rows ?? []).map((r) => r.observed_days_per_unit as number).reverse();
    if (values.length > 0) update.days_per_unit = learnedDaysPerUnit(values);
  }
  return update;
}

async function saveItem(ctx: Ctx, id: string, patch: StockUpdate): Promise<StockItem | { error: string }> {
  const { data, error } = await ctx.supabase
    .from("stock_items")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", ctx.user.id)
    .select()
    .single();
  return error || !data ? { error: error?.message ?? "Erro ao salvar" } : data;
}

export async function createStockItem(values: StockItemFormValues, today: string): Promise<Result> {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };

  if (!isOwnStockPhotoPath(String(values.photo_path ?? ""), ctx.user.id)) return NO_PHOTO;
  const parsed = stockItemSchema.safeParse(values);
  const day = dateSchema.safeParse(today);
  if (!parsed.success || !day.success) return INVALID;

  const { data, error } = await ctx.supabase
    .from("stock_items")
    .insert({
      user_id: ctx.user.id,
      name: parsed.data.name,
      category: parsed.data.category ?? null,
      quantity: parsed.data.quantity,
      days_per_unit: parsed.data.days_per_unit,
      min_quantity: parsed.data.min_quantity,
      unit: parsed.data.unit,
      price: parsed.data.price ?? null,
      last_counted_on: day.data,
      photo_path: parsed.data.photo_path,
    })
    .select()
    .single();
  if (error || !data) return { error: error?.message ?? "Erro ao criar" };

  const item = await ensureBuyTask(ctx, data, day.data);
  revalidate(item.buy_task_id !== null);
  return { item };
}

export async function updateStockItem(id: string, values: Partial<StockItemFormValues>, today: string): Promise<Result> {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };

  const parsed = stockItemUpdateSchema.safeParse(values);
  const day = dateSchema.safeParse(today);
  if (!parsed.success || !day.success) return INVALID;

  const current = await loadItem(ctx, id);
  if (!current) return NOT_FOUND;

  const { quantity, ...rest } = parsed.data;
  if (rest.photo_path !== undefined && !isOwnStockPhotoPath(rest.photo_path, ctx.user.id)) return NO_PHOTO;
  // A new unit makes the old count, pace and threshold meaningless (1 un is not 1 kg): all must be given again.
  const unitChanged = rest.unit !== undefined && rest.unit !== current.unit;
  if (unitChanged && (quantity === undefined || rest.days_per_unit === undefined || rest.min_quantity === undefined)) return INVALID;
  const patch: StockUpdate = {
    ...(rest.name !== undefined && { name: rest.name }),
    ...(rest.category !== undefined && { category: rest.category }),
    ...(rest.min_quantity !== undefined && { min_quantity: rest.min_quantity }),
    ...(rest.days_per_unit !== undefined && { days_per_unit: rest.days_per_unit }),
    ...(rest.photo_path !== undefined && { photo_path: rest.photo_path }),
    ...(unitChanged && { unit: rest.unit }),
    // R$ per un is not R$ per kg: a new unit drops the old price unless a new one comes with it.
    ...(rest.price !== undefined ? { price: rest.price } : unitChanged && { price: null }),
  };



  // The UI sends quantity only when the user changed the displayed estimate, so any given quantity is a real count.
  if (quantity !== undefined) {
    const counted = await recordCount(ctx, current, "contagem", quantity, day.data, !unitChanged);
    if ("error" in counted) return counted;
    // Manual days_per_unit wins over the freshly learned one.
    Object.assign(patch, { ...counted, ...(rest.days_per_unit !== undefined && { days_per_unit: rest.days_per_unit }) });
  }

  const saved = await saveItem(ctx, id, patch);
  if ("error" in saved) return saved;
  if (unitChanged) {
    // After the save, so a failed save keeps the old pace. The new count was recorded without an observation.
    const { error } = await ctx.supabase
      .from("stock_events")
      .update({ observed_days_per_unit: null })
      .eq("item_id", id)
      .eq("user_id", ctx.user.id);
    if (error) return { error: error.message };
  }
  if (current.photo_path && current.photo_path !== saved.photo_path) await removePhoto(ctx, current.photo_path);
  const item = await ensureBuyTask(ctx, saved, day.data);
  revalidate(item.buy_task_id !== saved.buy_task_id);
  return { item };
}

export async function deleteStockItem(id: string): Promise<{ ok: true } | { error: string }> {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };

  const item = await loadItem(ctx, id);
  if (!item) return NOT_FOUND;

  // Remove the open buy task (and its Calendar event); ignore failure, e.g. already deleted.
  if (item.buy_task_id) await deleteTask(item.buy_task_id);

  const { error } = await ctx.supabase.from("stock_items").delete().eq("id", id).eq("user_id", ctx.user.id);
  if (error) return { error: error.message };
  if (item.photo_path) await removePhoto(ctx, item.photo_path);
  revalidate(true);
  return { ok: true };
}

export async function markRestocked(id: string, bought: number, today: string): Promise<Result> {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };

  const b = boughtSchema.safeParse(bought);
  const day = dateSchema.safeParse(today);
  if (!b.success || !day.success) return INVALID;

  const current = await loadItem(ctx, id);
  if (!current) return NOT_FOUND;

  // Ignore a failed completion: the user may have deleted the task already.
  if (current.buy_task_id) await updateTask(current.buy_task_id, { status: "done" }, day.data);

  const { error } = await ctx.supabase.from("stock_events").insert({
    user_id: ctx.user.id,
    item_id: id,
    type: "compra",
    quantity: b.data,
    occurred_on: day.data,
  });
  if (error) return { error: error.message };

  const saved = await saveItem(ctx, id, {
    quantity: remainingUnits(current, day.data) + b.data,
    last_counted_on: day.data,
    last_notified_on: null,
    buy_task_id: null,
  });
  if ("error" in saved) return saved;
  revalidate(true);
  return { item: saved };
}

async function countAndCheck(id: string, type: "acabou" | "contagem", real: number, today: string): Promise<Result> {
  const ctx = await getCalendarContext();
  if (!ctx) return { error: "Não autenticado" };

  const current = await loadItem(ctx, id);
  if (!current) return NOT_FOUND;

  const counted = await recordCount(ctx, current, type, real, today);
  if ("error" in counted) return counted;
  const saved = await saveItem(ctx, id, counted);
  if ("error" in saved) return saved;
  const item = await ensureBuyTask(ctx, saved, today, type === "acabou");
  revalidate(item.buy_task_id !== saved.buy_task_id);
  return { item };
}

export async function markEmpty(id: string, today: string): Promise<Result> {
  const day = dateSchema.safeParse(today);
  if (!day.success) return INVALID;
  return countAndCheck(id, "acabou", 0, day.data);
}

export async function countStock(id: string, quantity: number, today: string): Promise<Result> {
  const q = countSchema.safeParse(quantity);
  const day = dateSchema.safeParse(today);
  if (!q.success || !day.success) return INVALID;
  return countAndCheck(id, "contagem", q.data, day.data);
}
