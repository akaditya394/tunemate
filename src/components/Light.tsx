"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

const YT = /^https:\/\/i\.ytimg\.com\/vi\/([\w-]{6,})\//;

/** One cover, big: the stored picture at once, then the large one if the video has it. */
function Sheet({ url, className = "" }: { url: string; className?: string }) {
  const id = url.match(YT)?.[1];
  const [big, setBig] = useState(false);
  return (
    <span className={`print-cover ${className}`}>
      <img src={url} alt="" loading="eager" referrerPolicy="no-referrer" />
      {id && <img src={`https://i.ytimg.com/vi/${id}/hq720.jpg`} alt="" loading="lazy" referrerPolicy="no-referrer" onLoad={(e) => e.currentTarget.naturalWidth > 320 && setBig(true)} className={big ? "" : "opacity-0"} />}
    </span>
  );
}

/**
 * A page's picture: a cover photocopied in the page's one ink, fading into the paper where the words are.
 * Give it two and they're cut into strips and spliced, one from each: two people's music making one picture.
 * Put it first inside a `stock` block.
 */
export function Light({ left, right }: { left?: string | null; right?: string | null }) {
  const a = left ?? right;
  if (!a) return null;
  return (
    <div aria-hidden className="print">
      <div className="print-ink animate-fade-in">
        <Sheet url={a} />
        {left && right && left !== right && <Sheet url={right} className="splice" />}
      </div>
    </div>
  );
}

/** The same splice with a strip from each of several covers, across the whole width. */
export function Splice({ art }: { art: string[] }) {
  if (art.length < 2) return <Light left={art[0]} />;
  return (
    <div aria-hidden className="print wide">
      <div className="print-ink animate-fade-in flex">
        {art.map((url, i) => (
          <span key={url} className={`relative flex-1 overflow-hidden ${i > 4 ? "hidden md:block" : ""}`}>
            <Sheet url={url} />
          </span>
        ))}
      </div>
    </div>
  );
}
