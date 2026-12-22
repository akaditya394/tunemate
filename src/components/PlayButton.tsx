"use client";

import { useSyncExternalStore } from "react";
import { player, videoId, type PlayerSong } from "@/lib/player";

export interface Playable {
  title: string;
  artist: string;
  art?: string | null;
  url?: string | null;
}

/** All the songs in the same [data-queue] list, so the next one follows on by itself. */
function queueAround(el: HTMLElement, song: PlayerSong): [PlayerSong[], number] {
  const seen = new Set<string>();
  const queue: PlayerSong[] = [];
  el.closest("[data-queue]")?.querySelectorAll<HTMLElement>("[data-song]").forEach((n) => {
    const s = JSON.parse(n.dataset.song!) as PlayerSong;
    if (!seen.has(s.id)) queue.push(s);
    seen.add(s.id);
  });
  const at = queue.findIndex((s) => s.id === song.id);
  return at < 0 ? [[song], 0] : [queue, at];
}

/**
 * Plays a song in the docked player.
 *   cover   lies over artwork; shows on hover (always on touch screens)
 *   round   a solid button on its own
 */
export function PlayButton({ song, variant = "round", className = "" }: { song: Playable; variant?: "cover" | "round" | "big"; className?: string }) {
  const id = videoId(song.url, song.art);
  const now = useSyncExternalStore(player.subscribe, player.get, player.empty);
  if (!id) return null;
  const current = now.queue[now.index]?.id === id;
  const on = current && now.playing;
  const item: PlayerSong = { id, title: song.title, artist: song.artist, art: song.art ?? null };
  const icon = on ? <Bars /> : <PlayIcon className={variant === "big" ? "h-7 w-7" : "h-5 w-5"} />;
  return (
    <button
      type="button"
      data-current={current || undefined}
      data-song={JSON.stringify(item)}
      aria-label={`${on ? "Pause" : "Play"} ${song.title} by ${song.artist}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (current) return player.setPlaying(!now.playing);
        player.play(...queueAround(e.currentTarget, item));
      }}
      className={
        variant === "cover"
          ? `absolute inset-0 z-10 grid h-full w-full place-items-center rounded-[inherit] text-white transition-[background-color,opacity] duration-150 ${current ? "bg-black/40 opacity-100" : "bg-black/30 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 hover:opacity-100"} ${className}`
          : `grid shrink-0 place-items-center bg-accent text-accent-on transition-transform duration-150 ease-out hover:scale-105 active:scale-95 ${variant === "big" ? "h-14 w-14" : "h-10 w-10"} ${className}`
      }
    >
      {icon}
    </button>
  );
}

export function PlayIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M7 4.500v15a.8.8 0 0 0 1.200.7l12.300-7.500a.8.8 0 0 0 0-1.400L8.200 3.800A.8.8 0 0 0 7 4.500z" />
    </svg>
  );
}

function Bars() {
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden>
      {[0, 240, 120].map((d) => (
        <span key={d} className="h-full w-[3px] origin-bottom animate-eq rounded-full bg-current" style={{ animationDelay: `-${d}ms` }} />
      ))}
    </span>
  );
}
