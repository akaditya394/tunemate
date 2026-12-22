"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markBinTrack, revealBinOwners, type BinMark, type BinOwner } from "@/app/actions/bins";
import { binCategory, capitalise } from "@tunemate/core/bins/classify";
import type { BinTrack } from "@/lib/bins/server";
import { Frame } from "@/components/Frame";
import { PlayLink, Byline } from "@/components/community/SongCard";
import { ConnectButton } from "@/components/ConnectButton";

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
      <div className="flex items-center justify-between gap-3 border-y border-ink py-4">
        <p className="min-w-0 truncate text-ink-muted">
          Skipped {track.title}. It won&apos;t come back.
        </p>
        <button onClick={() => mark("skipped", false)} disabled={pending} className="shrink-0 text-[15px] text-ink-muted hover:text-accent">
          Undo
        </button>
      </div>
    );
  }

  const meta = [track.genre && capitalise(track.genre), track.release_year, track.language].filter(Boolean);
  return (
    <article className="group/bin flex h-full animate-fade-up flex-col" style={{ animationDelay: `${delay}ms` }}>
      <Frame url={track.art_url} seed={track.title + track.artist} label={track.title} play={{ title: track.title, artist: track.artist, url: track.url }} className="w-full" />
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 text-[15px]">
        <span className="font-bold text-accent">{cat.short}</span>
        <span className="text-ink-muted">{track.owner_count === 1 ? "Only one person has it" : `Only ${track.owner_count} people have it`}</span>
      </div>
      <h3 className="headline mt-1 line-clamp-2 break-words text-[18px] sm:text-[21px]">
        {track.title}
      </h3>
      <p className="truncate text-[16px] text-ink-soft">{track.artist}</p>
      <p className="mt-2 text-[15px] leading-snug text-ink-soft">
        {track.reason}
        {meta.length > 0 && <span className="block text-ink-muted">{meta.join(", ")}</span>}
      </p>

      <div className="mt-auto space-y-2.5 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <PlayLink song={song} />
          <button
            onClick={() => mark("saved", !marks.saved)}
            disabled={pending}
            aria-pressed={marks.saved}
            className={`btn-sm ${marks.saved ? "btn-primary" : "btn-ghost"}`}
          >
            {marks.saved ? "Saved" : "Save"}
          </button>
          <button
            onClick={() => mark("interesting", !marks.interesting)}
            disabled={pending}
            aria-pressed={marks.interesting}
            className={`btn-sm ${marks.interesting ? "btn-ink" : "btn-ghost"}`}
          >
            Interesting
          </button>
          <button onClick={() => mark("skipped", true)} disabled={pending} className="-my-2.5 ml-auto py-2.5 pl-3 text-[15px] text-ink-muted hover:text-accent">
            Skip
          </button>
        </div>

        {owners === null ? (
          <button onClick={reveal} disabled={pending} className="btn-ghost btn-sm w-full">
            {pending ? "Looking…" : "Who has this?"}
          </button>
        ) : owners.length ? (
          <ul className="space-y-2 border-t border-ink pt-3">
            {owners.map((o) => (
              <li key={o.author.id} className="flex items-center justify-between gap-2">
                <Byline author={o.author} />
                <ConnectButton otherId={o.author.id} initial={o.state} compact />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink-muted">The person who has this keeps to themselves right now, so they stay anonymous.</p>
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
      className="hover:text-accent"
    >
      {pending ? "…" : label}
    </button>
  );
}
