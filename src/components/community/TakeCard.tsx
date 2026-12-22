"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { voteHotTake } from "@/app/actions/community";

/** Agree or not: the side with more votes takes more of the bar. Votes apply instantly and roll back on error. */
export function TakeVote({
  takeId,
  agree,
  disagree,
  mine,
  commentCount,
  showCommentsLink = true,
}: {
  takeId: string;
  agree: number;
  disagree: number;
  mine: boolean | null;
  commentCount: number;
  showCommentsLink?: boolean;
}) {
  const [s, setS] = useState({ agree, disagree, mine });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const total = s.agree + s.disagree;
  const pct = total ? Math.round((100 * s.agree) / total) : 50;

  function vote(v: boolean) {
    const prev = s;
    const nextMine = s.mine === v ? null : v;
    const next = { ...s, mine: nextMine };
    if (s.mine === true) next.agree--;
    if (s.mine === false) next.disagree--;
    if (nextMine === true) next.agree++;
    if (nextMine === false) next.disagree++;
    setS(next);
    setError(null);
    start(async () => {
      const r = await voteHotTake(takeId, nextMine);
      if (!r.ok) {
        setS(prev);
        setError(r.error);
      }
    });
  }

  return (
    <div className="space-y-2" aria-busy={pending}>
      <div className="grid gap-x-1.5 transition-[grid-template-columns] duration-500 ease-out" style={{ gridTemplateColumns: `minmax(0, ${35 + pct * 0.3}fr) minmax(0, ${65 - pct * 0.3}fr)` }}>
        {(
          [
            [true, "Agree", pct],
            [false, "Nope", 100 - pct],
          ] as const
        ).map(([v, word, share]) => (
          <button
            key={word}
            type="button"
            onClick={() => vote(v)}
            aria-pressed={s.mine === v}
            aria-label={total ? `${word}, ${share}% of ${total} vote${total === 1 ? "" : "s"}` : word}
            className={`flex min-h-[52px] items-center justify-between gap-2 overflow-hidden px-4 transition-colors duration-200 active:scale-[0.98] ${v ? "rounded-l-full pl-5" : "flex-row-reverse rounded-r-full pr-5"} ${s.mine === v ? "bg-ink text-paper" : "bg-ink/10 hover:bg-ink/20"}`}
          >
            <span className="text-[18px] font-bold">
              {word}
            </span>
            {total > 0 && <span className="shrink-0 text-[17px] font-bold tabular-nums">{share}%</span>}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between text-[15px] text-ink-muted">
        <span>{total ? `${total} vote${total === 1 ? "" : "s"}` : "No votes yet. Pick a side."}</span>
        {showCommentsLink && (
          <Link href={`/community/takes/${takeId}`} className="link">
            {commentCount ? `${commentCount} repl${commentCount === 1 ? "y" : "ies"}` : "Argue about it"}
          </Link>
        )}
      </div>
      {error && <p className="note-err">{error}</p>}
    </div>
  );
}
