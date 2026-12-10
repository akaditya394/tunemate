"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText,
  className = "btn-primary",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? (
        <>
          {/* A tiny spinning record instead of a generic spinner. */}
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin-slow" aria-hidden>
            <circle cx="8" cy="8" r="7.5" fill="currentColor" />
            <circle cx="8" cy="8" r="2.6" fill="#e5432d" />
            <rect x="7.4" y="1.5" width="1.2" height="3" fill="#f2ece0" />
          </svg>
          {pendingText ?? "Working…"}
        </>
      ) : (
        children
      )}
    </button>
  );
}
