import type { NextRequest } from "next/server";
import { isSafePath, redirectTo } from "@/lib/redirect";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { AUTH_NEXT_COOKIE } from "@/lib/google-auth";

const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "recovery", "invite", "email_change"];

/**
 * Supabase redirects here after Google sign-in or account linking (?code=…, or ?error=… when it
 * failed) and from email links that use the token-hash template (?token_hash=…&type=…).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // Email links carry ?next=; Google round trips carry it in a short-lived cookie (see google-auth.ts).
  const cookieNext = request.cookies.get(AUTH_NEXT_COOKIE)?.value;
  const next = searchParams.get("next") ?? (cookieNext ? decodeURIComponent(cookieNext) : null);
  // Only allow same-site relative redirects.
  const safeNext = isSafePath(next) ? next : type === "recovery" ? "/reset-password" : "/playlists";
  // Linking starts from the profile page, so failures go back there instead of to the login form.
  const linking = safeNext.startsWith("/profile");

  const go = (path: string) => {
    const res = redirectTo(request, path);
    if (cookieNext) res.cookies.set(AUTH_NEXT_COOKIE, "", { path: "/auth", maxAge: 0 });
    return res;
  };
  const fail = (reason: string | null) => {
    const r = encodeURIComponent(reason ?? "auth");
    return go(linking ? `/profile?google_error=${r}#sign-in-methods` : `/login?error=${r}`);
  };

  const oauthError = searchParams.get("error_code") ?? searchParams.get("error");
  if (oauthError) return fail(oauthError);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return go(safeNext);
    return fail(error.code ?? null);
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return go(safeNext);
  }
  return fail(null);
}
