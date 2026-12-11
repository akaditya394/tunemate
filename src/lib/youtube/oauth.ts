/**
 * Google OAuth 2.0 for YouTube (YouTube Music playlists are YouTube playlists; there is
 * no separate public YouTube Music API).
 *
 * Scope: https://www.googleapis.com/auth/youtube.readonly only. Offline access, so a refresh
 * token lets us re-sync without asking again. Tokens are encrypted at rest (lib/music/accounts).
 * Env: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, NEXT_PUBLIC_SITE_URL.
 */
import { loadAccount, markExpired, updateTokens } from "@/lib/music/accounts";
import { ProviderError } from "@tunemate/core/music/types";

export const YOUTUBE_SCOPE = "https://www.googleapis.com/auth/youtube.readonly";
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";

export function youtubeRedirectUri(origin: string) {
  return `${process.env.NEXT_PUBLIC_SITE_URL || origin}/api/music/youtube/callback`;
}

export function youtubeAuthorizeUrl(state: string, redirectUri: string) {
  const qs = new URLSearchParams({
    client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: YOUTUBE_SCOPE,
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${qs}`;
}

async function tokenRequest(params: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "",
      ...params,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.access_token) {
    throw new OAuthError(`Google token request failed (${res.status}): ${body?.error ?? "unknown"}`, body?.error);
  }
  return body as { access_token: string; refresh_token?: string; expires_in: number; scope?: string };
}

/** A failed token request, with Google's error code ("invalid_grant" means the grant was revoked or expired). */
class OAuthError extends Error {
  constructor(
    message: string,
    readonly oauthError: string | undefined,
  ) {
    super(message);
    this.name = "OAuthError";
  }
}

export function exchangeYouTubeCode(code: string, redirectUri: string) {
  return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri });
}

export async function revokeYouTubeToken(token: string) {
  await fetch(`${REVOKE_URL}?token=${encodeURIComponent(token)}`, { method: "POST", signal: AbortSignal.timeout(8000) }).catch(() => null);
}

/** A valid access token for the user's connected YouTube account, refreshing it if needed. */
export async function getYouTubeAccessToken(userId: string): Promise<string | null> {
  const acct = await loadAccount(userId, "youtube");
  if (!acct || acct.status === "expired") return null;
  if (acct.expiresAt && acct.expiresAt.getTime() > Date.now() + 60_000) return acct.tokens.accessToken;
  if (!acct.tokens.refreshToken) {
    await markExpired(userId, "youtube");
    return null;
  }
  try {
    const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: acct.tokens.refreshToken });
    await updateTokens(
      userId,
      "youtube",
      { accessToken: t.access_token, refreshToken: t.refresh_token ?? acct.tokens.refreshToken },
      new Date(Date.now() + t.expires_in * 1000),
    );
    return t.access_token;
  } catch (e) {
    if (e instanceof OAuthError && e.oauthError === "invalid_grant") {
      // Revoked by the user or expired: ask them to reconnect instead of failing silently.
      await markExpired(userId, "youtube");
      return null;
    }
    throw new ProviderError("UPSTREAM", "Couldn't reach Google to refresh your YouTube connection. Try again.");
  }
}

/** YouTube channel name, shown as "Connected as …". */
export async function youtubeChannelName(accessToken: string): Promise<string | null> {
  const res = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  return body?.items?.[0]?.snippet?.title ?? null;
}
