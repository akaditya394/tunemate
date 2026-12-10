"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markBinTrack, revealBinOwners, type BinMark, type BinOwner } from "@/app/actions/bins";
import { binCategory, capitalise } from "@tunemate/core/bins/classify";
import type { BinTrack } from "@/lib/bins/server";
import { CoverArt } from "@/components/Art";
import { PlayLink, Byline } from "@/components/community/SongCard";
import { ConnectButton } from "@/components/ConnectButton";
import { ArtGlow } from "@/components/ArtGlow";

export function BinCard({ track, delay = 0 }: { track: BinTrack; delay?: number }) {
  const cat = binCategory(track.category);
  const [marks, setMarks] = useState({ saved: false, interesting: false });
  const [skipped, setSkipped] = useState(false);
  const [owners, setOwners] = useState<BinOwner[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const song = { track_id: track.track_id, title: track.title, artist: track.artist, art_url: track.art_url, url: track.url };

  function mark(m: BinMark, on: boolean) {
    setError(null);
    start(async () => {
      const r = await markBinTrack(track.track_key, m, on);
      if (!r.ok) return setError(r.error);
      if (m === "skipped") setSkipped(on);
      else setMarks((x) => ({ ...x, [m]: on }));
    });
  }

  function reveal() {
    setError(null);
    start(async () => {
      const r = await revealBinOwners(track.track_key);
      if (!r.ok) return setError(r.error);
      setOwners(r.owners);
    });
  }

  if (skipped) {
    return (
      <div className="flex h-full min-h-24 items-center justify-between gap-3 rounded-[3px] border-[1.5px] border-dashed border-rule px-4 py-3">
        <p className="min-w-0 truncate font-serif italic text-ink-muted">
          Skipped <span className="not-italic">{track.title}</span>. It won&apos;t come back.
        </p>
        <button onClick={() => mark("skipped", false)} disabled={pending} className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ink-muted hover:text-riso-red">
          Undo
        </button>
      </div>
    );
  }

  const meta = [track.genre && capitalise(track.genre), track.release_year, track.language].filter(Boolean);
  return (
    <article className="sheet glass-raised group/bin relative flex h-full animate-fade-up flex-col overflow-hidden hover:-translate-y-0.5" style={{ animationDelay: `${delay}ms` }}>
      <ArtGlow url={track.art_url} x="10%" y="0%" />
      <div className="relative flex gap-4 p-4">
        <div className="relative mr-4 shrink-0">
          {/* Pulled half out of the crate: the record slides from its sleeve as you hover. */}
          <div
            aria-hidden
            className="absolute inset-y-[5%] right-0 aspect-square rounded-full bg-vinyl transition-transform duration-700 ease-out group-hover/bin:translate-x-[30%] group-hover/bin:rotate-[120deg]"
            style={{ backgroundImage: "repeating-radial-gradient(circle, rgb(255 255 255 / 0.06) 0 1px, transparent 1px 4px)" }}
          >
            <span className="absolute inset-[38%] overflow-hidden rounded-full">
              <CoverArt url={track.art_url} seed={track.title + track.artist} className="h-full w-full" />
            </span>
            <span className="absolute inset-[48%] rounded-full bg-paper" />
          </div>
          <CoverArt url={track.art_url} seed={track.title + track.artist} alt="" className="relative h-28 w-28 translate-x-2 rounded-art shadow-art sm:h-32 sm:w-32" />
          <span className={`absolute -left-1 -top-2 z-10 -rotate-6 whitespace-nowrap rounded-[2px] border-[1.5px] border-ink px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${cat.bg} ${cat.fg}`}>
            {cat.emoji} {cat.short}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="headline line-clamp-2 text-[22px] leading-[1.05]">{track.title}</h3>
          <p className="mt-1 truncate font-serif italic text-ink-soft">by {track.artist}</p>
          {meta.length > 0 && <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-ink-muted">{meta.join(" · ")}</p>}
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-ink bg-paper-light px-2 dark:bg-white/[0.05] py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">
            <span aria-hidden>👤</span> {track.owner_count === 1 ? "1 listener has this" : `${track.owner_count} listeners have this`}
          </p>
        </div>
      </div>
      <p className="relative mx-4 border-l-[3px] border-riso-yellow pl-3 font-serif text-[15px] italic leading-snug text-ink-soft">{track.reason}</p>

      <div className="relative mt-auto space-y-3 p-4 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <PlayLink song={song} />
          <button
            onClick={() => mark("saved", !marks.saved)}
            disabled={pending}
            aria-pressed={marks.saved}
            className={`btn-sm ${marks.saved ? "btn-primary" : "btn-ghost"}`}
          >
            <span key={String(marks.saved)} className={marks.saved ? "inline-block animate-pop" : "inline-block"} aria-hidden>
              {marks.saved ? "★" : "☆"}
            </span>
            {marks.saved ? "Saved" : "Save"}
          </button>
          <button
            onClick={() => mark("interesting", !marks.interesting)}
            disabled={pending}
            aria-pressed={marks.interesting}
            className={`btn-sm ${marks.interesting ? "btn-ink" : "btn-ghost"}`}
          >
            <span key={String(marks.interesting)} className={marks.interesting ? "inline-block animate-pop" : "inline-block"} aria-hidden>
              {marks.interesting ? "✦" : "✧"}
            </span>
            Interesting
          </button>
          <button onClick={() => mark("skipped", true)} disabled={pending} className="-my-2.5 ml-auto py-2.5 pl-3 font-mono text-[10px] uppercase tracking-wider text-ink-muted hover:text-riso-red">
            Skip ✕
          </button>
        </div>

        {owners === null ? (
          <button onClick={reveal} disabled={pending} className="w-full rounded-[3px] border-[1.5px] border-dashed border-ink px-3 py-2 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-riso-yellow/40 dark:hover:bg-white/[0.06]">
            {pending ? "Looking…" : "🤝 Who's got this? Connect over it"}
          </button>
        ) : owners.length ? (
          <ul className="space-y-2 rounded-[3px] border-[1.5px] border-ink bg-paper-light p-3">
            {owners.map((o) => (
              <li key={o.author.id} className="flex items-center justify-between gap-2">
                <Byline author={o.author} />
                <ConnectButton otherId={o.author.id} initial={o.state} compact />
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-serif text-sm italic text-ink-muted">The person who has this keeps to themselves right now, so they stay anonymous.</p>
        )}
        {error && (
          <p role="alert" className="note-err">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}

export function UnkeepButton({ trackKey, mark, label }: { trackKey: string; mark: "saved" | "interesting"; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await markBinTrack(trackKey, mark, false);
          if (r.ok) router.refresh();
        })
      }
      className="hover:text-riso-red"
    >
      {pending ? "…" : label}
    </button>
  );
}
