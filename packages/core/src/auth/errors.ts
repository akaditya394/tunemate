// Sign-in error wording shared by the website and the Android app.

/** Turns Supabase/Google OAuth error codes into something a person can act on. */
export function describeAuthError(code: string | null | undefined, linking: boolean): string {
  switch (code) {
    case "identity_already_exists":
      return "That Google account is already connected to a different TuneMate account. Log in with it there, or pick another Google account.";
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
