"use client";

import { useState } from "react";

export function ShareMatchButton({ score, name, explanation }: { score: number; name: string; explanation: string }) {
  const [copied, setCopied] = useState(false);
  const text = `TuneMate says I'm ${score}% in tune with ${name}. ${explanation}${/[.!?]$/.test(explanation) ? "" : "."}`;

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
    <button type="button" onClick={share} className="btn text-ink hover:bg-ink/10" aria-label="Share match">
      {copied ? "Copied!" : "Share"}
    </button>
  );
}
