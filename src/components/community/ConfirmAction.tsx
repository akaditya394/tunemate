"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/** A small destructive action (delete, withdraw) that asks once before it runs. */
export function ConfirmAction({
  label,
  confirm,
  action,
  redirectTo,
  className = "text-[15px] text-ink-muted hover:text-accent",
}: {
  label: string;
  confirm: string;
  action: () => Promise<{ ok: boolean; error?: string }>;
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={className}>
        {label}
      </button>
    );
  }
  return (
    <span className="inline-flex animate-fade-in items-center gap-2 text-[15px]">
      <span className="text-ink-soft">{confirm}</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await action();
            if (!r.ok) return setError(r.error ?? "Something went wrong.");
            if (redirectTo) router.push(redirectTo);
            else router.refresh();
            setAsking(false);
          })
        }
        className="font-bold text-accent hover:underline"
      >
        {pending ? "…" : "Yes"}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="text-ink-muted hover:text-ink">
        No
      </button>
      {error && <span className="normal-case tracking-normal text-riso-redDark">{error}</span>}
    </span>
  );
}
