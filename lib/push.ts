import "server-only";
import * as webpush from "web-push";
import type { PushSubscriptionRow } from "@/types/database.types";

export type PushPayload = { title: string; body: string; url: string };

export type SendPushResult = { sent: number; failed: number; goneEndpoints: string[] };

/**
 * Sends one payload to every subscription. Never throws on a send error:
 * 404/410 endpoints come back in `goneEndpoints` (caller deletes them),
 * other errors are logged and counted in `failed`.
 * Throws only if the VAPID env vars are missing or invalid.
 */
export async function sendPush(subs: PushSubscriptionRow[], payload: PushPayload): Promise<SendPushResult> {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const body = JSON.stringify(payload);
  const results = await Promise.allSettled(
    subs.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body)),
  );

  const out: SendPushResult = { sent: 0, failed: 0, goneEndpoints: [] };
  results.forEach((r, i) => {
    if (r.status === "fulfilled") return void out.sent++;
    const status = (r.reason as { statusCode?: number })?.statusCode;
    if (status === 404 || status === 410) return void out.goneEndpoints.push(subs[i].endpoint);
    out.failed++;
    // Endpoint is a bearer-like URL, so it is not logged.
    console.error("[push] send failed", status ?? (r.reason as Error)?.message ?? r.reason);
  });
  return out;
}
