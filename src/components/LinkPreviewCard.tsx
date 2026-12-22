"use client";

import { useState } from "react";
import type { LinkPreview } from "@tunemate/core/music/links";
import { videoId } from "@/lib/player";
import { Frame } from "./Frame";
import { Light } from "./Light";
import { PlayIcon } from "./PlayButton";

const PLATFORM: Record<LinkPreview["platform"], string> = {
  spotify: "Spotify",
  youtube: "YouTube",
  apple: "Apple Music",
};

/** A song or playlist shared in chat. YouTube songs play in the docked player; anything else opens its own player in place. */
export function LinkPreviewCard({ preview, mine }: { preview: LinkPreview; mine: boolean }) {
  const [playing, setPlaying] = useState(false);
  const tall = preview.kind === "playlist" || preview.kind === "album" || preview.kind === "artist";
  const embedHeight = preview.platform === "spotify" ? (tall ? 352 : 152) : preview.platform === "apple" ? (tall ? 450 : 175) : undefined;
  const song = !tall && videoId(preview.url) ? { title: preview.title, artist: preview.subtitle ?? "YouTube", url: preview.url } : undefined;

  if (playing && preview.embedUrl) {
    return (
      <iframe
        src={preview.embedUrl}
        title={preview.title}
        className="mt-2 block w-[440px] max-w-full rounded-card bg-black"
        style={embedHeight ? { height: embedHeight } : { aspectRatio: "16 / 9" }}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
      />
    );
  }
  return (
    <div className={`stock mt-2 flex w-[420px] max-w-full items-center gap-4 overflow-hidden p-3 text-left ${mine ? "ml-auto" : ""}`}>
      <Light left={preview.imageUrl} />
      <span className="group relative w-24 shrink-0 sm:w-28">
        <Frame url={preview.imageUrl} seed={preview.url} label={preview.title} play={song} className="w-full" />
        {!song && preview.embedUrl && (
          <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${preview.title}`} className="absolute inset-0 grid place-items-center rounded-art bg-black/40 text-white hover:bg-black/55">
            <PlayIcon className="h-8 w-8" />
          </button>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-[18px] font-bold leading-tight">{preview.title}</p>
        {preview.subtitle && <p className="mt-1 truncate text-[16px] text-ink-soft">{preview.subtitle}</p>}
        <a href={preview.url} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-block text-[15px]">
          Open in {PLATFORM[preview.platform]}
        </a>
      </div>
    </div>
  );
}
