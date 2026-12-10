/**
 * Spotify tokens.
 *  - App token: Client Credentials flow, cached in memory.
 *  - User token: Authorization Code flow (scopes playlist-read-private and
 *    playlist-read-collaborative), stored server-side in `spotify_tokens` and refreshed on demand.
 */
import { createAdminClient } from "@/lib/supabase/admin";

const ACCOUNTS = "https://accounts.spotify.com";
export const SPOTIFY_SCOPES = "playlist-read-private playlist-read-collaborative";

let appToken: { value: string; expiresAt: number } | null = null;

function basicAuth() {
  const id = process.env.SPOTIFY_CLIENT_ID ?? "";
  const secret = process.env.SPOTIFY_CLIENT_SECRET ?? "";
  return "Basic " + Buffer.from(`${id}:${secret}`).toString("base64");
}

async function tokenRequest(params: Record<string, string>) {
  const res = await fetch(`${ACCOUNTS}/api/token`, {
    method: "POST",
    headers: { Authorization: basicAuth(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.access_token) {
    throw new Error(`Spotify token request failed (${res.status}): ${body?.error_description ?? body?.error ?? "unknown"}`);
  }
  return body as { access_token: string; refresh_token?: string; expires_in: number; scope?: string };
}

export async function getAppToken(): Promise<string> {
  if (appToken && appToken.expiresAt > Date.now() + 60_000) return appToken.value;
  const t = await tokenRequest({ grant_type: "client_credentials" });
  appToken = { value: t.access_token, expiresAt: Date.now() + t.expires_in * 1000 };
  return t.access_token;
}

export function spotifyAuthorizeUrl(state: string) {
  const qs = new URLSearchParams({
    response_type: "code",
    client_id: process.env.SPOTIFY_CLIENT_ID ?? "",
    scope: SPOTIFY_SCOPES,
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI ?? "",
    state,
  });
  return `${ACCOUNTS}/authorize?${qs}`;
}

export async function exchangeCodeAndStore(userId: string, code: string) {
  const t = await tokenRequest({
    grant_type: "authorization_code",
    code,
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI ?? "",
  });
  if (!t.refresh_token) throw new Error("Spotify did not return a refresh token");
  const { error } = await createAdminClient()
    .from("spotify_tokens")
    .upsert({
      user_id: userId,
      access_token: t.access_token,
      refresh_token: t.refresh_token,
      expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
      scope: t.scope ?? null,
      updated_at: new Date().toISOString(),
    });
  if (error) throw error;
}

/** Returns a valid user access token, refreshing it if needed, or null if the user never linked Spotify. */
export async function getUserSpotifyToken(userId: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data } = await admin.from("spotify_tokens").select("*").eq("user_id", userId).maybeSingle();
  if (!data) return null;
  if (new Date(data.expires_at).getTime() > Date.now() + 60_000) return data.access_token;
  try {
    const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: data.refresh_token });
    await admin
      .from("spotify_tokens")
      .update({
        access_token: t.access_token,
        refresh_token: t.refresh_token ?? data.refresh_token,
        expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);
    return t.access_token;
  } catch {
    // Revoked or expired refresh token: forget it so the UI offers to reconnect.
    await admin.from("spotify_tokens").delete().eq("user_id", userId);
    return null;
  }
}

export async function hasSpotifyLink(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("spotify_tokens").select("user_id").eq("user_id", userId).maybeSingle();
  return Boolean(data);
}
