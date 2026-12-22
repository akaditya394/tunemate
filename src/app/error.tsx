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
    <main data-room="chats" className="stock !rounded-none flex min-h-dvh flex-col justify-center px-4 py-12 md:px-10">
      <h1 className="display text-[clamp(33px,4.9vw,64px)]">
        That broke
      </h1>
      <p className="mt-5 max-w-[44ch] text-[20px] leading-snug">Something broke on this page. Your data is safe, and we&apos;ve been told.</p>
      <div className="mt-7 flex flex-wrap gap-3">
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
