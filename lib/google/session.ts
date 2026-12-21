import { createClient } from "@/lib/supabase/server";

export async function refreshGoogleAccessToken(refreshToken: string): Promise<string | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }).toString(),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json() as { access_token?: string };
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

export async function getCalendarContext() {
  const supabase = await createClient();
  const [{ data: { user } }, { data: { session } }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getSession(),
  ]);

  if (!user) return null;

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("google_calendar_enabled, google_refresh_token")
    .eq("id", user.id)
    .single();

  // Fresh session has provider_token; after expiry use the stored refresh token
  let providerToken = session?.provider_token ?? null;

  if (!providerToken && profile?.google_refresh_token) {
    providerToken = await refreshGoogleAccessToken(profile.google_refresh_token);
  }

  return {
    supabase,
    user,
    providerToken,
    calendarEnabled: profile?.google_calendar_enabled ?? false,
    calendarId: "primary",
  };
}
