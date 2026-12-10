"use client";

import { useState } from "react";

export function ShareMatchButton({ score, name, explanation }: { score: number; name: string; explanation: string }) {
  const [copied, setCopied] = useState(false);
  const text = `TuneMate says I'm ${score}% in tune with ${name} 🎧 ${explanation}${/[.!?]$/.test(explanation) ? "" : "."}`;

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* user cancelled */
    }
  }

  return (
    <button type="button" onClick={share} className="btn-ghost btn-sm border-transparent hover:border-ink" aria-label="Share match">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13" />
      </svg>
      {copied ? "Copied!" : "Share"}
    </button>
  );
}
