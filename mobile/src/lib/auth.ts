/** Sign-in flows shared by the login screen and the deep-link callback. */
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { describeAuthError } from "@tunemate/core/auth/errors";
import { supabase } from "./supabase";

WebBrowser.maybeCompleteAuthSession();

/** tunemate://auth/callback in builds (must be on Supabase's redirect allow list). */
export const callbackUrl = () => Linking.createURL("auth/callback");

// On Android the redirect both resolves the browser session and opens the callback route; a code can be
// exchanged only once, so both paths share one exchange.
const exchanges = new Map<string, Promise<string | null>>();
export function exchangeCode(code: string): Promise<string | null> {
  if (!exchanges.has(code)) {
    exchanges.set(
      code,
      supabase.auth.exchangeCodeForSession(code).then(({ error }) => (error ? describeAuthError(error.code ?? null, false) : null)),
    );
  }
  return exchanges.get(code)!;
}

/** Handles whatever came back on the callback URL. Returns an error to show, or null once signed in. */
export async function completeFromUrl(params: Record<string, string | undefined>): Promise<string | null> {
  if (params.error_code || params.error) return describeAuthError(params.error_code ?? params.error, false);
  if (params.code) return exchangeCode(params.code);
  if (params.token_hash && params.type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: params.token_hash, type: params.type as "magiclink" | "signup" | "email" });
    return error ? describeAuthError(error.code ?? null, false) : null;
  }
  return describeAuthError(null, false);
}

/** Google through the system browser (PKCE). Returns an error to show, or null on success or cancel. */
export async function signInWithGoogle(): Promise<string | null> {
  const redirectTo = callbackUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) return error?.message ?? "Couldn't open Google. Try again.";
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== "success") return null; // closed by the member: nothing to report
  const url = new URL(res.url);
  const params = Object.fromEntries(url.searchParams.entries());
  return completeFromUrl(params);
}
