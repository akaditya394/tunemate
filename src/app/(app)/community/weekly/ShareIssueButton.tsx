"use client";

import { useState } from "react";

/** Shares the issue link with the phone share sheet, or copies it. */
export function ShareIssueButton({ issueNo }: { issueNo: number }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  async function share() {
    const url = `${window.location.origin}/community/weekly/${issueNo}`;
    const text = `TuneMate Weekly, issue ${issueNo}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setState("copied");
      setTimeout(() => setState("idle"), 2000);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState("error");
    }
  }
  return (
    <span className="flex items-center gap-2">
      <button type="button" onClick={share} className="btn-ink btn-sm">
        {state === "copied" ? "Link copied" : "Share this issue"}
      </button>
      {state === "error" && <span className="text-[13px] text-riso-red">Couldn&apos;t share. Try again.</span>}
    </span>
  );
}
