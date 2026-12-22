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
          await navigator.share({ files: [file], text: `I'm ${name} on TuneMate` });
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
      <button type="button" onClick={share} disabled={state === "busy"} className="btn-primary">
        {state === "busy" ? "Printing your card…" : state === "saved" ? "Saved!" : "Share my DNA card"}
      </button>
      {state === "error" && <span className="text-[15px] ml-3">Couldn&apos;t make the card. Try again.</span>}
    </>
  );
}
