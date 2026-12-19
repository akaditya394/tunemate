"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import type { RankedMatch } from "@tunemate/core/api/people";
import { layoutDial, nearestStop, scoreAt, signalAt } from "@tunemate/core/taste/dial";
import { scoreLabel } from "@tunemate/core/taste/summary";
import { Avatar, CoverArt } from "@/components/Art";
import { ConnectButton } from "@/components/ConnectButton";
import { Icebreakers } from "@/components/Icebreakers";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import { ShareMatchButton } from "@/components/ShareMatchButton";
import { Vinyl } from "@/components/Vinyl";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

function common(m: RankedMatch): string | null {
  const bits = [m.details.sharedArtistCount ? count(m.details.sharedArtistCount, "artist") : null, m.details.sharedTrackCount ? count(m.details.sharedTrackCount, "song") : null].filter(Boolean);
  return bits.length ? `${bits.join(" and ")} in common.` : null;
}

/**
 * People as radio stations: the scale slides under a fixed needle (native scrolling with snap points), the
 * number follows it, and the signal fades between people. `people` is best match first; `order` is the list's
 * own order (it can be sorted differently).
 */
export function Tuner({ people, order, twinId, sort }: { people: RankedMatch[]; order: string[]; twinId: string | null; sort: ReactNode }) {
  const scores = useMemo(() => people.map((p) => p.score), [people]);
  const dial = useMemo(() => layoutDial(scores), [scores]);
  const [index, setIndex] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const signal = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const i = Math.min(index, people.length - 1);
  const m = people[i]!;

  // Every scroll frame writes straight to the DOM; React only re-renders when the person changes.
  const follow = useCallback(() => {
    const x = scroller.current?.scrollLeft ?? 0;
    if (number.current) number.current.textContent = String(Math.round(scoreAt(dial, scores, x)));
    if (signal.current) signal.current.style.opacity = String(signalAt(dial, x));
    setIndex(nearestStop(dial, x));
  }, [dial, scores]);
  useEffect(follow, [follow]);

  const tune = (n: number) => {
    const to = Math.max(0, Math.min(people.length - 1, n));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.current?.scrollTo({ left: dial.stops[to], behavior: calm ? "auto" : "smooth" });
  };

  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: people.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    tune(to);
    const n = Math.max(0, Math.min(people.length - 1, to));
    scroller.current?.querySelectorAll<HTMLElement>("[role=radio]")[n]?.focus({ preventScroll: true });
  };

  // Touch scrolls natively; a mouse can grab the scale and throw it.
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, from: e.currentTarget.scrollLeft, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.scrollSnapType = "none";
    }
    e.currentTarget.scrollLeft = d.from - dx;
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    const el = e.currentTarget;
    tune(nearestStop(dial, el.scrollLeft));
    window.setTimeout(() => (el.style.scrollSnapType = ""), 450);
  };

  const line = m.details.highlight ?? m.details.explanation;
  const shared = common(m);
  const byId = new Map(people.map((p, n) => [p.userId, n]));

  return (
    <div className="space-y-10">
      <section ref={top} aria-label="Tune in to your matches" className="scroll-mt-20">
        <div ref={signal} className="relative overflow-hidden">
          <Vinyl
            art={m.details.sharedTracks[0]?.art ?? m.details.sharedArtists[0]?.imageUrl}
            seed={m.userId}
            spinning
            className="!absolute !shadow-none -right-16 top-0 w-[248px] sm:right-0 sm:w-[300px]"
          />
          <div className="relative flex h-[248px] flex-col justify-end sm:h-[300px]" aria-hidden>
            {m.userId === twinId && <p className="mb-auto w-fit rounded-full bg-riso-yellow px-3 py-1 text-[14px] font-bold text-vinyl">Your taste twin</p>}
            <p className="text-[168px] font-bold leading-[0.78] tracking-[-0.07em] tabular-nums sm:text-[220px]">
              <span ref={number}>{Math.round(m.score)}</span>
              <span className="text-[48px] tracking-normal">%</span>
            </p>
          </div>
          <div className="mt-5 min-h-[128px]" aria-live="polite">
            <h2 className="headline truncate pb-1 text-[38px] sm:text-[48px]">
              {m.displayName}
              {m.city ? `, ${m.city}` : ""}
              <span className="sr-only">, {Math.round(m.score)}% in tune</span>
            </h2>
            <p className="mt-1.5 line-clamp-3 max-w-xl text-[18px] leading-snug text-ink-soft">
              {sentence(line)} {shared}
            </p>
          </div>
        </div>

        <div className="relative mt-4">
          <div
            ref={scroller}
            role="radiogroup"
            aria-label="Matches, closest first"
            onScroll={follow}
            onKeyDown={onKey}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className="no-scrollbar flex h-[104px] cursor-grab snap-x snap-mandatory select-none overflow-x-auto overscroll-x-contain rounded-card bg-paper-light active:cursor-grabbing"
          >
            <div className="dial-ticks flex-[0_0_50%]" style={{ "--tick-x": "right" } as React.CSSProperties} />
            <div className="dial-ticks relative shrink-0 grow-0" style={{ width: dial.width }}>
              {people.map((p, n) => (
                <button
                  key={p.userId}
                  type="button"
                  role="radio"
                  aria-checked={n === i}
                  aria-label={`${p.displayName}, ${Math.round(p.score)}% in tune`}
                  tabIndex={n === i ? 0 : -1}
                  onClick={() => tune(n)}
                  style={{ left: dial.stops[n] }}
                  className={`absolute top-0 flex h-[74px] w-[76px] -translate-x-1/2 snap-center flex-col items-center gap-1.5 pt-3 text-[14px] font-semibold ${n === i ? "text-ink" : "text-ink-muted hover:text-ink"}`}
                >
                  <Avatar url={p.avatarUrl} name={p.displayName} seed={p.userId} className={`h-7 w-7 text-[11px] transition-transform duration-100 ${n === i ? "scale-110" : ""}`} />
                  <span className="w-full truncate px-1 text-center leading-tight">{p.displayName}</span>
                </button>
              ))}
            </div>
            <div className="dial-ticks flex-[0_0_50%]" style={{ "--tick-x": `${-(dial.width % 50)}px` } as React.CSSProperties} />
          </div>
          <div aria-hidden className="pointer-events-none absolute bottom-0 left-1/2 h-9 w-1 -translate-x-1/2 rounded-t-full bg-riso-red" />
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <button type="button" onClick={() => tune(i - 1)} disabled={i === 0} aria-label="Closer match" className="btn-ghost h-[52px] w-[52px] shrink-0 !px-0">
            <Step back />
          </button>
          <div className="flex min-w-0 flex-1 justify-center gap-2.5 [&_.btn-ink]:min-h-[52px] [&_.btn-primary]:min-h-[52px] [&_.btn]:min-h-[52px]">
            <ConnectButton key={m.userId} otherId={m.userId} initial={m.connection} />
            <Link href={`/u/${m.userId}`} className="btn-ghost">
              Profile
            </Link>
          </div>
          <button type="button" onClick={() => tune(i + 1)} disabled={i === people.length - 1} aria-label="Next match" className="btn-ghost h-[52px] w-[52px] shrink-0 !px-0">
            <Step />
          </button>
        </div>
      </section>

      <section key={m.userId} aria-label={`What you share with ${m.displayName}`} className="sheet p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[20px] font-bold">{scoreLabel(m.score)}</h3>
          <ShareMatchButton score={m.score} name={m.displayName} explanation={m.details.explanation} />
        </div>
        {(m.details.sharedArtists.length > 0 || m.details.sharedTracks.length > 0) && (
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {m.details.sharedArtists.length > 0 && (
              <div className="min-w-0">
                <h4 className="label">You both play</h4>
                <ul className="flex flex-wrap gap-1.5">
                  {m.details.sharedArtists.map((a) => (
                    <li key={a.name} className="chip gap-2 !py-1 !pl-1 text-ink">
                      <Avatar url={a.imageUrl} name={a.name} seed={a.name} className="h-7 w-7 text-[11px]" />
                      {a.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {m.details.sharedTracks.length > 0 && (
              <div className="min-w-0">
                <h4 className="label">Same songs</h4>
                <ul className="space-y-2">
                  {m.details.sharedTracks.slice(0, 4).map((t) => (
                    <li key={`${t.name}-${t.artist}`} className="flex items-center gap-3">
                      <CoverArt url={t.art} seed={t.name + t.artist} className="h-10 w-10 shrink-0 rounded-art" />
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate font-semibold">{t.name}</span>
                        <span className="block truncate text-[14px] text-ink-muted">{t.artist}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <ScoreBreakdown details={m.details} />
        <Icebreakers otherId={m.userId} otherName={m.displayName} variant="card" />
      </section>

      <section aria-labelledby="everyone-heading">
        <h2 id="everyone-heading" className="headline text-[28px]">
          Everyone
        </h2>
        <div className="mt-3">{sort}</div>
        <ul className="mt-3 space-y-1.5">
          {order.map((id) => {
            const n = byId.get(id)!;
            const p = people[n]!;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    top.current?.scrollIntoView({ block: "start" });
                    tune(n);
                  }}
                  className={`flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl px-3 py-2 text-left transition-colors duration-100 active:scale-[0.99] ${n === i ? "bg-paper-bright" : "bg-paper-light hover:bg-paper-bright"}`}
                >
                  <Avatar url={p.avatarUrl} name={p.displayName} seed={p.userId} className="h-11 w-11" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-bold leading-tight">{p.displayName}</span>
                    <span className="block truncate text-[14px] text-ink-muted">{common(p) ?? p.details.explanation}</span>
                  </span>
                  <span className="text-[22px] font-bold tabular-nums">{Math.round(p.score)}%</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Step({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="currentColor" aria-hidden>
      <path d={back ? "M6 5h3v14H6zM20 5v14L10 12z" : "M15 5h3v14h-3zM4 5v14l10-7z"} />
    </svg>
  );
}
