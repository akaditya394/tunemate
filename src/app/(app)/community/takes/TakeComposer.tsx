"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { postHotTake } from "@/app/actions/community";

const PROMPTS = [
  "Bollywood music peaked in the 2000s.",
  "Lyrics matter more than production.",
  "Most popular songs are overrated.",
  "Radiohead is an acquired taste.",
  "The album version is always better than the single.",
];

export function TakeComposer() {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [hint, setHint] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Rotate the example in the placeholder so the box never looks the same twice.
  useEffect(() => {
    const t = setInterval(() => setHint((h) => (h + 1) % PROMPTS.length), 4000);
    return () => clearInterval(t);
  }, []);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await postHotTake(body);
          if (!r.ok) return setError(r.error);
          setBody("");
          router.push("/community/takes");
          router.refresh();
        });
      }}
      className="relative overflow-hidden rounded-[6px] border-[1.5px] border-ink bg-riso-red p-4 text-cream shadow-[4px_4px_0_rgb(var(--rule))]"
    >
      <div className="halftone pointer-events-none absolute inset-0 opacity-20" aria-hidden />
      <label htmlFor="take" className="relative font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
        Say the quiet part loud 🌶
      </label>
      <textarea
        id="take"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={280}
        rows={2}
        placeholder={`e.g. ${PROMPTS[hint]}`}
        className="relative mt-2 w-full resize-none rounded-[3px] border-[1.5px] border-ink bg-cream px-3 py-2.5 font-serif text-[19px] text-vinyl placeholder:text-vinyl/40 focus:outline-none focus:ring-2 focus:ring-riso-yellow"
      />
      <div className="relative mt-2 flex items-center justify-between gap-3">
        <span className="font-mono text-[10px]">{body.length}/280 · music opinions only, be kind to people</span>
        <button type="submit" disabled={pending || body.trim().length < 8} className="btn-sm rounded-[3px] border-[1.5px] border-ink bg-cream px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-vinyl transition duration-200 hover:-translate-y-px disabled:opacity-50">
          {pending ? "Posting…" : "Post take"}
        </button>
      </div>
      {error && <p className="relative mt-2 rounded-[3px] bg-cream px-2 py-1 text-sm text-riso-redDark">{error}</p>}
    </form>
  );
}
