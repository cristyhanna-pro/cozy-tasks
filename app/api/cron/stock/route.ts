import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPush } from "@/lib/push";
import { createBuyTaskForItem } from "@/lib/stock-tasks";
import { buyTaskDueDate, pushBody, todayInSaoPaulo } from "@/lib/stock";
import { isAuthorizedCron, planStockRun } from "@/lib/stock-cron";

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return new NextResponse(null, { status: 401 });

  const db = createAdminClient();
  const today = todayInSaoPaulo();
  const counts = { users: 0, tasksCreated: 0, pushesSent: 0, failed: 0 };

  const { data: items, error } = await db.from("stock_items").select("*");
  if (error || !items) {
    console.error("stock cron: load items failed", error?.message);
    return NextResponse.json({ ...counts, failed: 1 }, { status: 500 });
  }

  for (const [userId, plan] of planStockRun(items, today)) {
    counts.users++;
    try {
      for (const item of plan.toTask) {
        // No user OAuth session in the cron, so no Google Calendar sync here.
        const id = await createBuyTaskForItem(db, item, buyTaskDueDate(item, today), { token: null, enabled: false });
        if (id) counts.tasksCreated++;
      }
      if (plan.toNotify.length === 0) continue;

      const { data: subs, error: subsError } = await db.from("push_subscriptions").select("*").eq("user_id", userId);
      if (subsError) throw new Error(subsError.message);

      let sent = 0;
      if (subs.length > 0) {
        const res = await sendPush(subs, { title: "Hora de comprar", body: pushBody(plan.toNotify.map((i) => i.name)), url: "/estoque" });
        sent = res.sent;
        counts.pushesSent += res.sent;
        if (res.goneEndpoints.length > 0) await db.from("push_subscriptions").delete().in("endpoint", res.goneEndpoints);
      }
      // Mark notified only if something was delivered or nobody can be reached; if every send failed, retry tomorrow.
      if (sent > 0 || subs.length === 0) {
        const { error: markError } = await db
          .from("stock_items")
          .update({ last_notified_on: today })
          .in("id", plan.toNotify.map((i) => i.id));
        if (markError) throw new Error(markError.message);
      }
    } catch (e) {
      counts.failed++;
      console.error("stock cron: user failed", e instanceof Error ? e.message : "unknown");
    }
  }

  return NextResponse.json(counts);
}
