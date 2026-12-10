"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

/** When the root layout itself fails there is no stylesheet: plain, readable markup on black. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(error, `root ${window.location.pathname}`);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#000", color: "#f2ece0", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24 }}>
        <main>
          <h1 style={{ fontSize: 40, margin: 0 }}>The record skipped</h1>
          <p style={{ opacity: 0.8 }}>TuneMate hit a problem loading. Your data is safe, and we&apos;ve been told.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "12px 20px", background: "#e5432d", color: "#fff", border: 0, fontWeight: 700, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
