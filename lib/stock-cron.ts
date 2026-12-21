import type { StockItem } from "@/types/database.types";
import { needsBuyTask, needsNotification } from "@/lib/stock";

/** Fails closed: an unset or empty CRON_SECRET never authorizes ("Bearer undefined" must not match). */
export function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && request.headers.get("authorization") === `Bearer ${secret}`;
}

export type UserPlan = { toTask: StockItem[]; toNotify: StockItem[] };

/** Groups items by user and picks which need a buy task and which need today's push. */
export function planStockRun(items: StockItem[], today: string): Map<string, UserPlan> {
  const plans = new Map<string, UserPlan>();
  for (const item of items) {
    const plan = plans.get(item.user_id) ?? { toTask: [], toNotify: [] };
    if (needsBuyTask(item, today)) plan.toTask.push(item);
    if (needsNotification(item, today)) plan.toNotify.push(item);
    plans.set(item.user_id, plan);
  }
  return plans;
}
