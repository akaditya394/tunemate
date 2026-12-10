"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import type { LinkPreview } from "@tunemate/core/music/links";
import { CoverArt } from "./Art";
import { ArtGlow } from "./ArtGlow";

const PLATFORM: Record<LinkPreview["platform"], string> = {
  spotify: "Spotify",
  youtube: "YouTube",
  apple: "Apple Music",
};

/**
 * A song or playlist shared in chat, as a small record sleeve: artwork with the disc peeking out, tinted with
 * the sleeve's own colour, and an inline player on tap.
 */
export function LinkPreviewCard({ preview, mine }: { preview: LinkPreview; mine: boolean }) {
  const [playing, setPlaying] = useState(false);
  const tall = preview.kind === "playlist" || preview.kind === "album" || preview.kind === "artist";
  const embedHeight = preview.platform === "spotify" ? (tall ? 352 : 152) : preview.platform === "apple" ? (tall ? 450 : 175) : 200;

  return (
    <div
      className={`relative mt-1.5 w-72 max-w-full overflow-hidden rounded-[14px] border-[1.5px] border-ink bg-paper-light text-ink shadow-lift dark:border-white/10 dark:bg-white/[0.05] ${
        mine ? "rounded-br-[4px]" : "rounded-bl-[4px]"
      }`}
    >
      <ArtGlow url={preview.imageUrl} x="0%" y="50%" />
      {playing && preview.embedUrl ? (
        <iframe
          src={preview.embedUrl}
          title={preview.title}
          className="relative w-full"
          style={{ height: embedHeight }}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="group relative flex w-full items-center gap-3.5 p-2.5 pr-3 text-left" aria-label={`Play ${preview.title}`}>
          <div className="relative mr-3 shrink-0">
            {/* the record, sliding out of its sleeve on hover */}
            <div
              aria-hidden
              className="absolute inset-y-[6%] right-0 aspect-square rounded-full bg-vinyl transition-transform duration-500 ease-out group-hover:translate-x-[38%]"
              style={{ backgroundImage: "repeating-radial-gradient(circle, rgb(255 255 255 / 0.07) 0 1px, transparent 1px 3px)" }}
            >
              <span className="absolute inset-[42%] rounded-full bg-riso-red" />
            </div>
            <CoverArt url={preview.imageUrl} seed={preview.url} className="relative h-16 w-16 translate-x-1 rounded-[3px] shadow-lift" />
            <span className="absolute inset-0 translate-x-1 grid place-items-center rounded-[3px] bg-black/40 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="#fff" aria-hidden>
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-riso-red">♫ {mine ? "You shared" : "Shared with you"}</div>
            <div className="mt-0.5 line-clamp-2 text-[15px] font-semibold leading-tight">{preview.title}</div>
            <div className="mt-0.5 truncate font-serif text-[13px] italic text-ink-soft">{preview.subtitle ?? `${PLATFORM[preview.platform]} ${preview.kind}`}</div>
          </div>
        </button>
      )}
      <a
        href={preview.url}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex items-center justify-between border-t border-dashed border-ink/30 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted hover:text-ink dark:border-white/10"
      >
        <span>{playing ? "Playing here" : "Tap the sleeve to play"}</span>
        <span>Open in {PLATFORM[preview.platform]} ↗</span>
      </a>
    </div>
  );
}
