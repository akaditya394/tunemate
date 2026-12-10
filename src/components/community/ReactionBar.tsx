"use client";

import { useState, useTransition } from "react";
import { react } from "@/app/actions/community";
import { REACTIONS } from "@tunemate/core/community/shared";

/** One reaction per member per item: tap to react, tap the same one again to take it back. */
export function ReactionBar({
  kind,
  targetId,
  position,
  counts,
  mine,
  compact = false,
}: {
  kind: "mixtape" | "sotd" | "submission";
  targetId: string;
  position?: number;
  counts: Record<string, number>;
  mine: string | null;
  compact?: boolean;
}) {
  const [state, setState] = useState({ counts, mine });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function choose(emoji: string) {
    const prev = state;
    const next = { counts: { ...state.counts }, mine: state.mine === emoji ? null : emoji };
    if (state.mine) next.counts[state.mine] = Math.max(0, (next.counts[state.mine] ?? 1) - 1);
    if (next.mine) next.counts[next.mine] = (next.counts[next.mine] ?? 0) + 1;
    setState(next);
    setError(null);
    start(async () => {
      const r = await react(kind, targetId, next.mine, position);
      if (!r.ok) {
        setState(prev);
        setError(r.error);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1" aria-busy={pending}>
      {REACTIONS.map((r) => {
        const n = state.counts[r.emoji] ?? 0;
        const active = state.mine === r.emoji;
        if (compact && !n && !active) {
          return (
            <button
              key={r.emoji}
              type="button"
              onClick={() => choose(r.emoji)}
              title={r.label}
              aria-label={r.label}
              className="grid h-7 w-7 place-items-center rounded-full text-[14px] opacity-40 grayscale transition duration-200 hover:scale-110 hover:opacity-100 hover:grayscale-0"
            >
              {r.emoji}
            </button>
          );
        }
        return (
          <button
            key={r.emoji}
            type="button"
            onClick={() => choose(r.emoji)}
            title={r.label}
            aria-label={`${r.label}${n ? `, ${n}` : ""}`}
            aria-pressed={active}
            className={`flex h-7 items-center gap-1 rounded-full border-[1.5px] px-2 font-mono text-[11px] font-semibold transition duration-200 ease-out hover:-translate-y-px active:scale-95 ${
              active ? "border-ink bg-riso-yellow text-vinyl" : "border-ink/30 hover:border-ink"
            }`}
          >
            <span key={String(active)} className={`inline-block text-[13px] ${active ? "animate-pop" : ""}`}>{r.emoji}</span>
            {n > 0 && <span>{n}</span>}
          </button>
        );
      })}
      {error && <span className="ml-1 font-mono text-[11px] text-riso-redDark">{error}</span>}
    </div>
  );
}
