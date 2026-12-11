"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { GoogleMark } from "@/components/GoogleMark";
import { GOOGLE_AUTH_ENABLED as GOOGLE_ENABLED, authCallbackUrl, describeAuthError, describePasswordError } from "@/lib/google-auth";

export function AuthForm() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("mode");
  const [mode, setMode] = useState<"signin" | "signup" | "reset">(initial === "signup" || initial === "reset" ? initial : "signin");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error") ? describeAuthError(params.get("error"), false) : null);
  const [notice, setNotice] = useState<string | null>(params.get("deleted") ? "Your account and everything in it has been deleted." : null);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const supabase = createClient();

    if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authCallbackUrl("/reset-password") });
      setLoading(false);
      // The same answer whether or not the email has an account, so the form can't be used to find members.
      if (error && error.status !== 400) return setError("Couldn't send the email right now. Try again in a few minutes.");
      return setNotice("If there's an account for that email, a reset link is on its way. It works once, for an hour.");
    }

    if (mode === "signup") {
      const displayName = String(form.get("display_name") ?? "").trim();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName }, emailRedirectTo: `${siteUrl}/auth/callback` },
      });
      setLoading(false);
      if (error) return setError(describePasswordError(error));
      if (!data.session) return setNotice("Check your inbox to confirm your email, then log in.");
      router.push("/playlists");
      router.refresh();
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError(describePasswordError(error));
      router.push("/matches");
      router.refresh();
    }
  }

  async function google() {
    setError(null);
    setGoogleLoading(true);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        // New members start by importing a playlist; returning ones go to their matches.
        redirectTo: authCallbackUrl(mode === "signup" ? "/playlists" : "/matches"),
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setGoogleLoading(false);
      setError(error.message);
    }
  }

  return (
    <div className="relative animate-fade-up">
      <span className="absolute -right-3 -top-5 z-10 rotate-6 border-[1.5px] border-ink bg-riso-yellow px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em]">
        {mode === "signup" ? "Members wanted" : mode === "reset" ? "Locked out" : "Members only"}
      </span>
      <div className="sheet overflow-hidden shadow-[6px_6px_0_rgb(var(--rule))]">
        <div className="flex items-end justify-between border-b-[1.5px] border-ink bg-riso-red px-6 pb-4 pt-6 text-paper-light">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] opacity-90">TuneMate listening club</p>
            <h1 className="headline mt-1 text-[44px]">{mode === "signup" ? "Get your card" : mode === "reset" ? "Lost the key" : "Welcome back"}</h1>
          </div>
          <svg viewBox="0 0 40 40" className="mb-1 h-10 w-10 animate-spin-slow" aria-hidden>
            <circle cx="20" cy="20" r="19" fill="#1b1915" />
            <circle cx="20" cy="20" r="7" fill="#f5d547" />
            <circle cx="20" cy="20" r="1.5" fill="#1b1915" />
          </svg>
        </div>
        <div className="p-6">
      <p className="font-serif text-[17px] italic text-ink-soft">
        {mode === "signup" ? "Takes under a minute. Bring a playlist." : mode === "reset" ? "We'll email you a link to set a new password." : "Your people missed you. Probably."}
      </p>

      {GOOGLE_ENABLED && mode !== "reset" && (
      <>
      <button type="button" onClick={google} disabled={googleLoading} className="btn-ghost mt-6 w-full py-2.5">
        <GoogleMark />
        {googleLoading ? "Opening Google…" : "Continue with Google"}
      </button>

      <div className="my-5 flex items-center gap-3 font-mono text-[11px] uppercase text-ink-muted">
        <div className="rule-dashed flex-1" /> or <div className="rule-dashed flex-1" />
      </div>
      </>
      )}

      <form onSubmit={onSubmit} className={`space-y-4 ${GOOGLE_ENABLED && mode !== "reset" ? "" : "mt-6"}`}>
        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="display_name">
              Name on the card
            </label>
            <input id="display_name" name="display_name" required maxLength={50} className="input" placeholder="What should people call you?" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          {mode === "signup" && <p className="mt-1 text-xs text-ink-muted">Never shown to other users.</p>}
        </div>
        {mode !== "reset" && (
        <div>
          <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="password">
            Password
          </label>
          {mode === "signin" && (
            <button type="button" className="py-1 text-xs font-semibold text-riso-red underline underline-offset-4 hover:text-ink" onClick={() => { setMode("reset"); setError(null); setNotice(null); }}>
              Forgot it?
            </button>
          )}
          </div>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            className="input"
          />
          {mode === "signup" && <p className="mt-1 text-xs text-ink-muted">At least 8 characters.</p>}
        </div>
        )}
        {mode === "signup" && (
          <p className="text-xs text-ink-muted">
            By creating an account you confirm you&apos;re 18 or over and agree to the{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-ink">Terms</Link>,{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy Policy</Link> and{" "}
            <Link href="/guidelines" className="underline underline-offset-2 hover:text-ink">Community Guidelines</Link>.
          </p>
        )}
        {error && <p className="note-err" role="alert">{error}</p>}
        {notice && <p className="note-info">{notice}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-[13px]">
          {loading ? "Dropping the needle…" : mode === "signup" ? "Create account →" : mode === "reset" ? "Send reset link →" : "Log in →"}
        </button>
      </form>

      <div className="rule-dashed mt-6" />
      <p className="mt-4 text-center text-sm text-ink-soft">
        {mode === "signup" ? "Already a member?" : mode === "reset" ? "Remembered it?" : "New here?"}{" "}
        <button
          type="button"
          className="font-semibold text-riso-red underline decoration-2 underline-offset-4 hover:text-ink"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
            setNotice(null);
          }}
        >
          {mode === "signin" ? "Get a card" : "Log in"}
        </button>
      </p>
        </div>
      </div>
    </div>
  );
}
