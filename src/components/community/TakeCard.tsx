"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { voteHotTake } from "@/app/actions/community";

/** The opinion itself plus the agree/disagree meter. Votes apply instantly and roll back on error. */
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
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => vote(true)}
          aria-pressed={s.mine === true}
          className={`btn-sm rounded-full border-[1.5px] border-ink px-3 font-mono text-[11px] font-bold uppercase tracking-wider transition duration-200 ease-out hover:-translate-y-px active:scale-95 ${
            s.mine === true ? "bg-riso-green text-cream" : "bg-paper-light"
          }`}
        >
          👍 Agree
        </button>
        <div className="relative h-3 flex-1 overflow-hidden rounded-full border-[1.5px] border-ink bg-riso-red" role="img" aria-label={total ? `${pct}% agree, ${100 - pct}% disagree, ${total} votes` : "No votes yet"}>
          <div className="h-full bg-riso-green transition-[width] duration-500 ease-out" style={{ width: `${total ? pct : 50}%` }} />
          {!total && <div className="absolute inset-0 bg-paper" />}
        </div>
        <button
          type="button"
          onClick={() => vote(false)}
          aria-pressed={s.mine === false}
          className={`btn-sm rounded-full border-[1.5px] border-ink px-3 font-mono text-[11px] font-bold uppercase tracking-wider transition duration-200 ease-out hover:-translate-y-px active:scale-95 ${
            s.mine === false ? "bg-riso-red text-cream" : "bg-paper-light"
          }`}
        >
          👎 Nope
        </button>
      </div>
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-ink-muted">
        <span>{total ? `${pct}% agree · ${100 - pct}% disagree · ${total} vote${total === 1 ? "" : "s"}` : "No votes yet. Pick a side."}</span>
        {showCommentsLink && (
          <Link href={`/community/takes/${takeId}`} className="font-semibold text-ink underline decoration-riso-red decoration-2 underline-offset-4">
            {commentCount ? `${commentCount} repl${commentCount === 1 ? "y" : "ies"}` : "Argue about it"} →
          </Link>
        )}
      </div>
      {error && <p className="note-err">{error}</p>}
    </div>
  );
}
