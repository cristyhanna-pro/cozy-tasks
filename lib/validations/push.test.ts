import { describe, it, expect } from "vitest";
import { pushEndpointSchema } from "./push";

describe("pushEndpointSchema", () => {
  it("accepts known push services over https only", () => {
    expect(pushEndpointSchema.safeParse("https://fcm.googleapis.com/fcm/send/abc").success).toBe(true);
    expect(pushEndpointSchema.safeParse("https://web.push.apple.com/QWxh").success).toBe(true);
    expect(pushEndpointSchema.safeParse("https://evil.com/x").success).toBe(false);
    expect(pushEndpointSchema.safeParse("https://push.apple.com.evil.com/x").success).toBe(false);
    expect(pushEndpointSchema.safeParse("http://fcm.googleapis.com/fcm/send/abc").success).toBe(false);
  });
});
