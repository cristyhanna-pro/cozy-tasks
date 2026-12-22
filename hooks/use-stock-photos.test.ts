import { describe, it, expect, vi } from "vitest";

const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient }));

import { uploadStockPhoto } from "./use-stock-photos";

function setup(session: unknown, sessionError: unknown = null, uploadError: unknown = null) {
  const upload = vi.fn(async () => ({ error: uploadError }));
  createClient.mockReturnValue({
    auth: { getSession: async () => ({ data: { session }, error: sessionError }) },
    storage: { from: () => ({ upload }) },
  });
  return upload;
}

const session = { user: { id: "u1" } };
const blob = new Blob();

describe("uploadStockPhoto", () => {
  it("uploads into the local session user's folder", async () => {
    setup(session);
    expect(await uploadStockPhoto(blob)).toMatch(/^u1\//);
  });

  it("asks to sign in again only when there is no session", async () => {
    setup(null);
    await expect(uploadStockPhoto(blob)).rejects.toThrow("Sessão expirada. Entre de novo.");
  });

  it.each([
    ["a failed token refresh", null, { message: "Failed to fetch" }, null],
    ["a failed upload", session, null, { message: "Failed to fetch" }],
  ])("shows the friendly copy on %s", async (_, s, sessionError, uploadError) => {
    setup(s, sessionError, uploadError);
    await expect(uploadStockPhoto(blob)).rejects.toThrow(/^Não consegui usar essa foto\. Tente outra\.$/);
  });
});
