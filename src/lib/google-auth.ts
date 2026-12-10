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

/** Turns Supabase/Google OAuth error codes into something a person can act on. */
export function describeAuthError(code: string | null | undefined, linking: boolean): string {
  switch (code) {
    case "identity_already_exists":
      return "That Google account is already connected to a different Tunemate account. Log in with it there, or pick another Google account.";
    case "manual_linking_disabled":
      return "Connecting Google to an existing account isn't switched on yet. Try again later.";
    case "access_denied":
      return linking ? "Google connection cancelled. Nothing changed." : "Google sign-in was cancelled.";
    case "email_exists":
    case "user_already_exists":
      return "An account with that email already exists. Log in with your password, then connect Google from your profile.";
    default:
      return linking
        ? "Couldn't connect your Google account. Please try again."
        : "That sign-in link has expired or was already used. Sign in again below.";
  }
}
