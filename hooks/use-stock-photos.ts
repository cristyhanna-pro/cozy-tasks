"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { newStockPhotoPath, STOCK_PHOTO_BUCKET } from "@/lib/stock-photos";

const NO_URLS: Record<string, string> = {};
const UPLOAD_FAILED = "Não consegui usar essa foto. Tente outra.";

/** Uploads a resized photo into the user's own folder and returns its storage path. */
export async function uploadStockPhoto(blob: Blob): Promise<string> {
  const supabase = createClient();
  // getSession reads the local session: getUser needs the network and would report "expired" offline.
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  // An error here is a token refresh that failed (e.g. offline), not proof the session is gone.
  if (sessionError) throw new Error(UPLOAD_FAILED);
  const user = session?.user;
  if (!user) throw new Error("Sessão expirada. Entre de novo.");
  const path = newStockPhotoPath(user.id, crypto.randomUUID());
  const { error } = await supabase.storage.from(STOCK_PHOTO_BUCKET).upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw new Error(UPLOAD_FAILED);
  return path;
}

/** Signed URLs (1h) for the given photo paths, fetched in one batch. `urls` maps path → url. */
export function useStockPhotoUrls(paths: string[]): { urls: Record<string, string>; error: Error | null } {
  const sorted = [...paths].sort();
  const { data, error } = useQuery({
    queryKey: ["stock-photos", ...sorted],
    enabled: sorted.length > 0,
    staleTime: 50 * 60 * 1000, // refresh before the 1h signature runs out
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData, // a new path set keeps the old URLs on screen while it loads
    queryFn: async () => {
      const { data, error } = await createClient().storage.from(STOCK_PHOTO_BUCKET).createSignedUrls(sorted, 3600);
      if (error) throw new Error(`Não consegui carregar as fotos: ${error.message}`);
      return Object.fromEntries(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])));
    },
  });
  return { urls: data ?? NO_URLS, error };
}
