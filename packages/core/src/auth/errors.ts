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

/**
 * Email-and-password errors in plain words. Supabase's own messages ("Invalid login credentials",
 * "User already registered") read like system output; unknown errors keep Supabase's message.
 */
export function describePasswordError(error: { code?: string; status?: number; message: string; name?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match. Check them, or reset your password.";
    case "user_already_exists":
    case "email_exists":
      return "There's already an account with that email. Log in instead, or reset your password if you've lost it.";
    case "weak_password":
      return "Pick a stronger password: at least 8 characters, and not a common one.";
    case "email_address_invalid":
      return "That email address doesn't look right. Check it and try again.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many tries in a short time. Wait a few minutes, then try again.";
    case "email_not_confirmed":
      return "Confirm your email first: open the link we sent you, then log in.";
  }
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return "Can't reach TuneMate. Check your connection and try again.";
  return error.message;
}
