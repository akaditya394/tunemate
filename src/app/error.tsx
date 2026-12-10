"use client";

import { useEffect } from "react";
import Link from "next/link";
import { reportError } from "@/lib/report-error";

/** A page that crashed: say so plainly, report it, and offer a way back. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(error, window.location.pathname);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <p className="kicker">Error</p>
      <h1 className="headline mt-1 text-5xl">The record skipped</h1>
      <p className="mt-2 font-serif text-lg italic text-ink-soft">Something broke on this page. Your data is safe, and we&apos;ve been told.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/matches" className="btn-ghost">
          Back to your people
        </Link>
      </div>
    </main>
  );
}
