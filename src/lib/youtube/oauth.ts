/**
 * Google OAuth 2.0 for YouTube (YouTube Music playlists are YouTube playlists; there is
 * no separate public YouTube Music API).
 *
 * Scope: https://www.googleapis.com/auth/youtube.readonly only. Offline access, so a refresh
 * token lets us re-sync without asking again. Tokens are encrypted at rest (lib/music/accounts).
 * Env: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, NEXT_PUBLIC_SITE_URL.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { loadAccount, markExpired, saveAccount, updateTokens } from "@/lib/music/accounts";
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

// ---------------------------------------------------------------------------
// Connecting from the Android app
//
// The app has no website cookie, so the cookie check above can't bind Google's answer to a member.
// Instead the state is signed and names the member and where to send them back. Google returns to the
// website's callback, which only forwards `code` and `state` to the app; the app then calls
// /api/v1/music/youtube/complete with its own session, and the server checks the state names that same
// member before exchanging the code. A link someone else started can't attach their Google account to
// you, or yours to them.
// ---------------------------------------------------------------------------

const APP_STATE_TTL_MS = 10 * 60 * 1000;

/** Return addresses the callback may forward to: the app's own scheme, Expo Go, and the local dev server. */
export function isAllowedAppReturn(url: string): boolean {
  if (/^(tunemate|exp|exps):\/\/[^\s]*$/i.test(url)) return true;
  return process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/[^\s]*$/.test(url);
}

function stateKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("TOKEN_ENCRYPTION_KEY is not set");
  // A key just for this purpose, derived from the token key, so a state signature is never a token-key output.
  return createHmac("sha256", Buffer.from(raw, "base64")).update("tunemate:youtube-app-state:v1").digest();
}

function sign(body: string) {
  return createHmac("sha256", stateKey()).update(body).digest("base64url");
}

/** `app.<payload>.<signature>`, payload = base64url JSON {u: member id, r: return URL, e: expiry ms, n: nonce}. */
export function signAppState(userId: string, returnTo: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ u: userId, r: returnTo, e: now + APP_STATE_TTL_MS, n: randomBytes(8).toString("hex") })).toString("base64url");
  return `app.${payload}.${sign(payload)}`;
}

export function isAppState(state: string | null): state is string {
  return !!state && state.startsWith("app.");
}

/** The state's contents when the signature checks out and it hasn't expired, else null. */
export function readAppState(state: string, now = Date.now()): { userId: string; returnTo: string } | null {
  const [prefix, payload, sig] = state.split(".");
  if (prefix !== "app" || !payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { u?: unknown; r?: unknown; e?: unknown };
    if (typeof p.u !== "string" || typeof p.r !== "string" || typeof p.e !== "number" || p.e < now) return null;
    if (!isAllowedAppReturn(p.r)) return null;
    return { userId: p.u, returnTo: p.r };
  } catch {
    return null;
  }
}

/**
 * Finishes a connection: exchanges Google's code, checks read access was granted, stores the tokens.
 * Returns a status word the website and the app both turn into a message.
 */
export async function finishYouTubeConnect(
  userId: string,
  code: string,
  redirectUri: string,
): Promise<"connected" | "no-scope"> {
  const t = await exchangeYouTubeCode(code, redirectUri);
  // Google lets people untick scopes; without read access there's nothing to do.
  if (t.scope && !t.scope.split(" ").includes(YOUTUBE_SCOPE)) {
    await revokeYouTubeToken(t.refresh_token ?? t.access_token);
    return "no-scope";
  }
  const label = await youtubeChannelName(t.access_token);
  await saveAccount(
    userId,
    "youtube",
    { accessToken: t.access_token, refreshToken: t.refresh_token ?? null },
    { expiresAt: new Date(Date.now() + t.expires_in * 1000), scope: t.scope ?? YOUTUBE_SCOPE, accountLabel: label },
  );
  return "connected";
}
