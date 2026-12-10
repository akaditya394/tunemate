"use client";

import { useState } from "react";

/** Shares the DNA card image (phone share sheet), or downloads it where sharing files isn't supported. */
export function DnaShareButton({ name }: { name: string }) {
  const [state, setState] = useState<"idle" | "busy" | "saved" | "error">("idle");

  async function share() {
    setState("busy");
    try {
      const res = await fetch("/api/dna/card", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File([blob], "my-musical-dna.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: `I'm ${name} on TuneMate 🎧` });
          setState("idle");
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return setState("idle");
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setState("saved");
      setTimeout(() => setState("idle"), 2200);
    } catch {
      setState("error");
    }
  }

  return (
    <>
      <button type="button" onClick={share} disabled={state === "busy"} className="btn-ink btn-sm">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13" />
        </svg>
        {state === "busy" ? "Printing your card…" : state === "saved" ? "Saved!" : "Share my DNA card"}
      </button>
      {state === "error" && <span className="text-[13px] text-riso-red">Couldn&apos;t make the card. Try again.</span>}
    </>
  );
}
