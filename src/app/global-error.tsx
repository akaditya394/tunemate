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
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#0a0708", color: "#ffe8ee", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24 }}>
        <main>
          <h1 style={{ fontSize: 40, margin: 0 }}>That broke</h1>
          <p style={{ opacity: 0.8 }}>TuneMate hit a problem loading. Your data is safe, and we&apos;ve been told.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "12px 20px", background: "#ff6292", color: "#0a0708", border: 0, fontWeight: 700, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
