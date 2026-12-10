"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { UserIdentity } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { GoogleMark } from "@/components/GoogleMark";
import { authCallbackUrl, describeAuthError } from "@/lib/google-auth";

/** Lets a member connect (or disconnect) Google as a second way to log in to the same account. */
export function SignInMethods() {
  const params = useSearchParams();
  const router = useRouter();
  const [identities, setIdentities] = useState<UserIdentity[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(params.get("google_error") ? describeAuthError(params.get("google_error"), true) : null);
  const [notice, setNotice] = useState<string | null>(params.get("linked") === "google" ? "Google connected. You can now log in with either." : null);

  const load = useCallback(async () => {
    const { data, error } = await createClient().auth.getUserIdentities();
    if (error) setError("Couldn't load your sign-in methods.");
    setIdentities(data?.identities ?? []);
  }, []);

  useEffect(() => {
    load();
    // Drop the one-off status from the URL so a refresh doesn't show it again.
    if (params.get("google_error") || params.get("linked")) router.replace("/profile#sign-in-methods", { scroll: false });
  }, [load, params, router]);

  const google = identities?.find((i) => i.provider === "google");
  const hasEmail = identities?.some((i) => i.provider === "email");
  const canDisconnect = Boolean(google && identities && identities.length > 1);

  async function connect() {
    setError(null);
    setNotice(null);
    setBusy(true);
    const { error } = await createClient().auth.linkIdentity({
      provider: "google",
      options: { redirectTo: authCallbackUrl("/profile?linked=google#sign-in-methods"), queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setBusy(false);
      setError(describeAuthError(error.code ?? null, true));
    }
  }

  async function disconnect() {
    if (!google) return;
    setError(null);
    setBusy(true);
    const { error } = await createClient().auth.unlinkIdentity(google);
    setBusy(false);
    setConfirming(false);
    if (error) return setError("Couldn't disconnect Google. Please try again.");
    setNotice("Google disconnected. Log in with your email and password from now on.");
    await load();
  }

  const googleEmail = typeof google?.identity_data?.email === "string" ? google.identity_data.email : null;

  return (
    <section id="sign-in-methods" className="sheet scroll-mt-24 p-5">
      <h2 className="headline text-2xl">Sign-in methods</h2>
      <p className="mt-1 text-[13px] text-ink-muted">Ways to log in to this account. Only you can see these.</p>

      <ul className="mt-4 divide-y divide-dashed divide-ink/30 border-y-[1.5px] border-ink">
        <li className="flex items-center gap-3 py-3">
          <span className="grid h-8 w-8 place-items-center border-[1.5px] border-ink font-mono text-sm" aria-hidden>@</span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Email &amp; password</div>
            <div className="text-[13px] text-ink-muted">
              {identities === null ? "Checking…" : hasEmail ? "Set up" : "Not set up. You signed up with Google."}
            </div>
          </div>
        </li>
        <li className="flex items-center gap-3 py-3">
          <span className="grid h-8 w-8 place-items-center border-[1.5px] border-ink bg-paper-light" aria-hidden>
            <GoogleMark />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">Google</div>
            <div className="truncate text-[13px] text-ink-muted">
              {identities === null
                ? "Checking…"
                : google
                  ? `Connected${googleEmail ? ` as ${googleEmail}` : ""}`
                  : "Log in with one tap using your Google account."}
            </div>
          </div>
          {identities === null ? (
            <span className="h-8 w-20 animate-pulse bg-ink/10" aria-hidden />
          ) : !google ? (
            <button type="button" onClick={connect} disabled={busy} className="btn-ghost btn-sm shrink-0">
              {busy ? "Opening…" : "Connect"}
            </button>
          ) : canDisconnect ? (
            confirming ? (
              <span className="flex shrink-0 gap-2">
                <button type="button" onClick={disconnect} disabled={busy} className="btn-danger btn-sm">
                  {busy ? "…" : "Disconnect"}
                </button>
                <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="btn-ghost btn-sm">
                  Keep
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="btn-ghost btn-sm shrink-0">
                Disconnect
              </button>
            )
          ) : (
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Only method</span>
          )}
        </li>
      </ul>

      {confirming && <p className="mt-3 text-[13px] text-ink-soft">You&apos;ll only be able to log in with your email and password after this.</p>}
      {error && <p className="note-err mt-3">{error}</p>}
      {notice && <p className="note-ok mt-3">{notice}</p>}
    </section>
  );
}
