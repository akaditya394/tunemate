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
      className="sheet px-4 py-5 sm:px-6"
    >
      <label htmlFor="take" className="display block text-[24px] sm:text-[28px]">
        Say the quiet part loud
      </label>
      <textarea
        id="take"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={280}
        rows={2}
        placeholder={`e.g. ${PROMPTS[hint]}`}
        className="input mt-4 resize-none text-[18px]"
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-[15px] text-ink-muted">{body.length} of 280. Music opinions only, be kind to people</span>
        <button type="submit" disabled={pending || body.trim().length < 8} className="btn-primary shrink-0 whitespace-nowrap">
          {pending ? "Posting…" : "Post take"}
        </button>
      </div>
      {error && <p className="note-err mt-3">{error}</p>}
    </form>
  );
}
