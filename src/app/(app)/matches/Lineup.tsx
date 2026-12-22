"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode } from "react";
import type { RankedMatch } from "@tunemate/core/api/people";
import { scoreLabel } from "@tunemate/core/taste/summary";
import { player, videoId, type PlayerSong } from "@/lib/player";
import { Avatar } from "@/components/Art";
import { ConnectButton } from "@/components/ConnectButton";
import { Frame } from "@/components/Frame";
import { Icebreakers } from "@/components/Icebreakers";
import { Light } from "@/components/Light";
import { PlayIcon } from "@/components/PlayButton";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import { Chevron, Shelf } from "@/components/Shelf";
import { SectionHead } from "@/components/SectionHead";
import { SongRow } from "@/components/community/SongCard";
import { ShareMatchButton } from "@/components/ShareMatchButton";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

function common(m: RankedMatch): string | null {
  const bits = [m.details.sharedArtistCount ? count(m.details.sharedArtistCount, "artist") : null, m.details.sharedTrackCount ? count(m.details.sharedTrackCount, "song") : null].filter(Boolean);
  return bits.length ? `${bits.join(" and ")} in common.` : null;
}

const songsOf = (m: RankedMatch) => m.details.sharedTracks.map((t) => ({ title: t.name, artist: t.artist, art_url: t.art, url: null }));

/**
 * Your people. The closest match opens the page: one of your covers and one of theirs, cut into strips and spliced. Everyone
 * else is one row below: pick a face and the whole top changes to them. `people` is best match first; `order`
 * is the full list's own order.
 */
export function Lineup({ people, order, twinId, sort, head, myArt }: { people: RankedMatch[]; order: string[]; twinId: string | null; sort: ReactNode; head: ReactNode; myArt: string | null }) {
  const [index, setIndex] = useState(0);
  const top = useRef<HTMLElement>(null);
  const i = Math.min(index, people.length - 1);
  const m = people[i]!;
  const byId = useMemo(() => new Map(people.map((p, n) => [p.userId, n])), [people]);
  const songs = songsOf(m);
  const theirs = songs.find((t) => t.art_url && t.art_url !== myArt)?.art_url ?? m.details.sharedArtists.find((a) => a.imageUrl)?.imageUrl ?? null;
  const score = Math.round(m.score);

  const pick = (n: number, scroll = true) => {
    setIndex(Math.max(0, Math.min(people.length - 1, n)));
    if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const playAll = () => {
    const queue = songs.flatMap((t): PlayerSong[] => {
      const id = videoId(t.art_url);
      return id ? [{ id, title: t.title, artist: t.artist, art: t.art_url }] : [];
    });
    if (queue.length) player.play(queue);
  };

  return (
    <>
      <header ref={top} className="stock bleed top pb-10 md:pb-14">
        <Light key={`light-${m.userId}`} left={myArt} right={theirs} />
        {head}
        <h1 className="sr-only">Your people, closest first</h1>

        <article key={m.userId} aria-label={`${m.displayName}, ${score}% in tune`} className="span mt-8 grid animate-wipe items-center gap-x-12 gap-y-9 md:min-h-[440px] md:mt-12 md:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
          <div className="min-w-0" aria-live="polite">
            <p className="text-[17px] font-semibold text-ink-soft">{m.userId === twinId ? "Your taste twin" : scoreLabel(m.score)}</p>
            <h2 className="mt-2 flex items-center gap-4">
              <Avatar url={m.avatarUrl} name={m.displayName} seed={m.userId} className="h-14 w-14 text-[22px] sm:h-[72px] sm:w-[72px] sm:text-[28px]" />
              <span className="display min-w-0 break-words text-[clamp(26px,8vw,38px)] sm:text-[60px] lg:text-[72px]">{m.displayName}</span>
            </h2>
            <p className="mt-5 max-w-[46ch] text-[18px] leading-snug sm:text-[21px]">
              <span className="font-bold">{score}% in tune.</span> {sentence(m.details.highlight ?? m.details.explanation)} {common(m)}
            </p>
            {(m.city || m.age) && <p className="mt-2 text-[16px] text-ink-soft">{[m.city, m.age].filter(Boolean).join(", ")}</p>}
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              {songs.some((t) => videoId(t.art_url)) && (
                <button type="button" onClick={playAll} className="btn-primary">
                  <PlayIcon className="-ml-1 h-5 w-5" /> Play what you share
                </button>
              )}
              <ConnectButton otherId={m.userId} initial={m.connection} quiet />
              <Link href={`/u/${m.userId}`} className="btn-ghost">
                See profile
              </Link>
              <ShareMatchButton score={m.score} name={m.displayName} explanation={m.details.explanation} />
            </div>
          </div>
          <Covers m={m} />
        </article>
      </header>

      <Shelf
        id="closest-heading"
        title="Closest to you"
        queue={false}
        className="pt-4"
        action={
          <span className="flex items-center md:hidden">
            <button type="button" onClick={() => pick(i - 1, false)} disabled={i === 0} aria-label="Closer match" className="icon-btn">
              <Chevron back />
            </button>
            <span className="text-[15px] tabular-nums text-ink-muted">
              {i + 1} of {people.length}
            </span>
            <button type="button" onClick={() => pick(i + 1, false)} disabled={i === people.length - 1} aria-label="Next match" className="icon-btn">
              <Chevron />
            </button>
          </span>
        }
      >
        {people.map((p, n) => (
          <li key={p.userId}>
            <button type="button" onClick={() => pick(n)} aria-pressed={n === i} aria-label={`${p.displayName}, ${Math.round(p.score)}% in tune`} className="group block w-[112px] text-center md:w-[148px]">
              <span className={`block rounded-full p-1 ring-[3px] transition-shadow duration-200 ${n === i ? "ring-accent" : "ring-transparent group-hover:ring-ink/30"}`}>
                <Avatar url={p.avatarUrl} name={p.displayName} seed={p.userId} className="aspect-square w-full text-[34px] md:text-[44px]" />
              </span>
              <span className="mt-2.5 block truncate text-[16px] font-bold">{p.displayName}</span>
              <span className="block text-[15px] tabular-nums text-ink-muted">{Math.round(p.score)}%</span>
            </button>
          </li>
        ))}
      </Shelf>

      <div key={`why-${m.userId}`} className="grid items-start gap-x-14 gap-y-10 pt-14 md:grid-cols-2">
        {songs.length > 0 && (
          <section aria-labelledby="shared-heading" className="min-w-0">
            <SectionHead id="shared-heading" title={`You and ${first(m.displayName)} both have`} caption={m.details.sharedTrackCount > songs.length ? `${songs.length} of ${m.details.sharedTrackCount} songs in common, rarest first` : undefined} />
            <ul className="mt-4" data-queue>
              {songs.map((t, n) => (
                <li key={n}>
                  <SongRow song={t} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="min-w-0">
          {m.details.sharedArtists.length > 0 && (
            <div className="mb-7">
              <SectionHead title="Artists you both play" />
              <p className="mt-3 max-w-[60ch] text-[18px] leading-relaxed text-ink-soft">
                {m.details.sharedArtists.map((a) => a.name).join(", ")}
                {m.details.sharedArtistCount > m.details.sharedArtists.length && ` and ${m.details.sharedArtistCount - m.details.sharedArtists.length} more`}
              </p>
            </div>
          )}
          <div className="space-y-3">
            <ScoreBreakdown details={m.details} />
            <Icebreakers otherId={m.userId} otherName={m.displayName} variant="card" />
          </div>
        </div>
      </div>

      <section aria-labelledby="everyone-heading" className="pt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2 id="everyone-heading" className="display text-[26px] sm:text-[32px]">
            Everyone
          </h2>
          {sort}
        </div>
        <ul className="mt-4 lg:columns-2 lg:gap-x-12">
          {order.map((id) => {
            const n = byId.get(id)!;
            const p = people[n]!;
            return (
              <li key={id} className="break-inside-avoid">
                <button type="button" onClick={() => pick(n)} aria-pressed={n === i} className="row w-[calc(100%+16px)] py-2.5 text-left">
                  <Avatar url={p.avatarUrl} name={p.displayName} seed={p.userId} className="h-12 w-12 text-[18px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-bold">{p.displayName}</span>
                    <span className="block truncate text-[15px] text-ink-muted">{common(p) ?? p.details.explanation}</span>
                  </span>
                  <span className="mast text-[17px] tabular-nums text-accent">{Math.round(p.score)}%</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

const first = (name: string) => name.trim().split(/\s+/)[0] || name;

/** The songs you both have, as covers, rarest first. Each one plays. */
function Covers({ m }: { m: RankedMatch }) {
  const seen = new Set<string>();
  // One per artist when that leaves enough: songs off one album share a picture under different addresses.
  const one = (key: (t: RankedMatch["details"]["sharedTracks"][number]) => string) => {
    seen.clear();
    return m.details.sharedTracks.filter((t) => t.art && !seen.has(key(t)) && seen.add(key(t)));
  };
  const artists = one((t) => t.artist);
  const songs = artists.length >= 3 ? artists : one((t) => t.art!);
  if (!songs.length) return null;
  // Along the foot of the splice, so the picture behind stays whole.
  return (
    <ul className="grid grid-cols-5 gap-2 self-end md:ml-auto md:w-full md:max-w-[560px]" data-queue>
      {songs.slice(0, 5).map((t, n) => (
        <li key={t.art} className="group">
          <Frame url={t.art} seed={t.name + t.artist} play={{ title: t.name, artist: t.artist }} className="animate-drop border-2 border-paper" style={{ animationDelay: `${n * 60}ms` }} />
        </li>
      ))}
    </ul>
  );
}
