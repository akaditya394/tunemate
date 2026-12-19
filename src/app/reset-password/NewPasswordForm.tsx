"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function NewPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) return setError("The two passwords don't match.");
    setError(null);
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setLoading(false);
      return setError(
        error.code === "same_password"
          ? "That's your current password. Pick a new one."
          : error.code === "weak_password"
            ? "That password is too easy to guess. Try a longer one."
            : "Couldn't save it. Try again, or ask for a new link.",
      );
    }
    router.replace("/matches");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div>
        <label className="label" htmlFor="password">
          New password
        </label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        <p className="mt-1 text-[13px] text-ink-muted">At least 8 characters.</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">
          Same again
        </label>
        <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      {error && (
        <p role="alert" className="note-err">
          {error}
        </p>
      )}
      <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-[13px]">
        {loading ? "Saving…" : "Save and sign in →"}
      </button>
    </form>
  );
}
