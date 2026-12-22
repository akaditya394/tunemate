"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, type CSSProperties } from "react";
import { glowFor } from "@tunemate/core/tokens/stage";
import { glowVars } from "@/lib/inks";
import { PlayButton } from "./PlayButton";

const YT = /^https:\/\/i\.ytimg\.com\/vi\/([\w-]{6,})\//;

/**
 * A cover, square. Our artwork is stored small: this shows the stored picture at once and swaps in the large one
 * when the video has it (YouTube answers a missing size with a 120px blank). Without art it shows the title on
 * its own light. Give it `play` to make the cover a play button.
 */
export function Frame({ url, seed, alt = "", label, className = "", style, play }: { url: string | null | undefined; seed: string; alt?: string; label?: string; className?: string; style?: CSSProperties; play?: { title: string; artist: string; url?: string | null } }) {
  const id = url?.match(YT)?.[1];
  const [big, setBig] = useState(false);
  if (!url) {
    return (
      <span className={`frame stock !rounded-art ${className}`} style={{ ...glowVars(glowFor(seed)), ...style }} role={alt ? "img" : undefined} aria-label={alt || undefined}>
        <span className="headline absolute inset-x-[8%] bottom-[8%] line-clamp-3 text-[clamp(13px,1.4vw,20px)]" aria-hidden={!!alt}>
          {label ?? seed}
        </span>
        {play && <PlayButton variant="cover" song={{ ...play, art: url }} />}
      </span>
    );
  }
  return (
    <span className={`frame group/art ${className}`} style={style}>
      <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer" draggable={false} />
      {id && (
        <img
          src={`https://i.ytimg.com/vi/${id}/hq720.jpg`}
          alt=""
          aria-hidden
          loading="lazy"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={(e) => e.currentTarget.naturalWidth > 320 && setBig(true)}
          className={`absolute inset-0 transition-opacity duration-300 ${big ? "opacity-100" : "opacity-0"}`}
        />
      )}
      {play && <PlayButton variant="cover" song={{ ...play, art: url }} />}
    </span>
  );
}
