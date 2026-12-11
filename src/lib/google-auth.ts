/** Google sign-in is shown only once the Google provider is configured in Supabase (see README). */
export const GOOGLE_AUTH_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

/** Cookie that carries "where to go after Google" through the round trip. */
export const AUTH_NEXT_COOKIE = "tm_auth_next";

/**
 * Where Supabase should send the browser back to after Google. Supabase only accepts redirect URLs
 * on its allow list (the bare /auth/callback), so the page to land on afterwards travels in a
 * short-lived cookie instead of a query string. Browser only.
 */
export function authCallbackUrl(next: string): string {
  document.cookie = `${AUTH_NEXT_COOKIE}=${encodeURIComponent(next)}; Path=/auth; Max-Age=600; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  return `${window.location.origin}/auth/callback`;
}

export { describeAuthError, describePasswordError } from "@tunemate/core/auth/errors";
