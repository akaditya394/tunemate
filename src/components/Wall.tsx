"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { PAIRS, pairOf } from "@tunemate/core/tokens/tiles";
import { Weave } from "./Weave";

const YT = /^https:\/\/i\.ytimg\.com\/vi\/([\w-]{6,})\//;

/** One cover, big: the stored picture at once, then the large one if the video has it. */
function Sheet({ url }: { url: string }) {
  const id = url.match(YT)?.[1];
  const [big, setBig] = useState(false);
  return (
    <span className="wall-cover">
      <img src={url} alt="" loading="eager" referrerPolicy="no-referrer" />
      {id && <img src={`https://i.ytimg.com/vi/${id}/hq720.jpg`} alt="" loading="lazy" referrerPolicy="no-referrer" onLoad={(e) => e.currentTarget.naturalWidth > 320 && setBig(true)} className={big ? "" : "opacity-0"} />}
    </span>
  );
}

/** A second pair that isn't the first, for the odd tile out. */
const other = (seed: string, step = 1) => `pair-${(pairOf(seed) + step) % PAIRS.length}`;

/**
 * The picture side of a poster: up to two covers set among tiles of pattern. The seed picks the patterns, so a person's
 * wall is always theirs. Put it first inside a `stock` block. `wide` tiles the whole block instead.
 */
export function Wall({ art = [], seed, scores, wide = false }: { art?: (string | null | undefined)[]; seed: string; scores?: number[]; wide?: boolean }) {
  const covers = [...new Set(art.filter((a): a is string => !!a))];
  if (wide) {
    return (
      <div aria-hidden className="wall wide">
        {Array.from({ length: 18 }, (_, i) => {
          const cover = i % 2 === Math.floor(i / 6) % 2 ? covers[(i >> 1) % Math.max(1, covers.length)] : undefined;
          return cover ? <Sheet key={i} url={cover} /> : <Weave key={i} seed={seed + i} cols={12} rows={5} className={`pair-${(i * 5 + (i >> 2)) % PAIRS.length}`} />;
        })}
      </div>
    );
  }
  const [a, b] = covers;
  return (
    <div aria-hidden className="wall">
      {a ? <Sheet url={a} /> : <Weave seed={`${seed}a`} cols={16} rows={7} />}
      <Weave seed={seed} scores={scores} cols={8} rows={scores ? 4 : 5} />
      <Weave seed={`${seed}b`} cols={10} rows={3} className={other(seed, 2)} />
      <Weave seed={`${seed}c`} cols={9} rows={4} className={other(seed, 3)} />
      {b ? <Sheet url={b} /> : <Weave seed={`${seed}d`} cols={16} rows={4} />}
    </div>
  );
}
