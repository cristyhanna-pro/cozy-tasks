import { describe, it, expect, vi, beforeEach } from "vitest";
import type { PushSubscriptionRow } from "@/types/database.types";

const { sendNotification, setVapidDetails } = vi.hoisted(() => ({
  sendNotification: vi.fn(),
  setVapidDetails: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("web-push", () => ({ default: { sendNotification, setVapidDetails } }));

import { sendPush } from "./push";

const sub = (n: string): PushSubscriptionRow => ({
  id: n, user_id: "u1", endpoint: `https://push.example/${n}`, p256dh: `p-${n}`, auth: `a-${n}`, created_at: "2026-12-21",
});
const subA = sub("a");
const subB = sub("b");
const subC = sub("c");
const payload = { title: "Hora de comprar", body: "Café", url: "/estoque" };

describe("sendPush", () => {
  beforeEach(() => {
    sendNotification.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("sends to all subs and reports 404/410 endpoints as gone", async () => {
    sendNotification.mockResolvedValueOnce({}).mockRejectedValueOnce({ statusCode: 410 }).mockRejectedValueOnce({ statusCode: 404 });
    const r = await sendPush([subA, subB, subC], payload);
    expect(r).toEqual({ sent: 1, failed: 0, goneEndpoints: [subB.endpoint, subC.endpoint] });
    expect(sendNotification).toHaveBeenCalledWith(
      { endpoint: subA.endpoint, keys: { p256dh: subA.p256dh, auth: subA.auth } },
      JSON.stringify(payload),
    );
    expect(setVapidDetails).toHaveBeenCalled();
  });

  it("counts other errors as failed without throwing, after trying every sub", async () => {
    sendNotification.mockRejectedValueOnce({ statusCode: 500 }).mockResolvedValueOnce({});
    const r = await sendPush([subA, subB], payload);
    expect(r).toEqual({ sent: 1, failed: 1, goneEndpoints: [] });
    expect(sendNotification).toHaveBeenCalledTimes(2);
  });
});
