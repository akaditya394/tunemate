"use client";

import { useEffect, useState } from "react";
import { pickAccent } from "@tunemate/core/art/color";

// One sample per image per page session.
const cache = new Map<string, string | null>();

function sample(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // artwork hosts (YouTube, Google) allow this; anything else just gets no glow
    img.referrerPolicy = "no-referrer";
    img.decoding = "async";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 16;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, 16, 16);
        resolve(pickAccent(ctx.getImageData(0, 0, 16, 16).data));
      } catch {
        resolve(null); // tainted canvas: the host didn't allow reading
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * A soft wash of the artwork's own colour behind a section. Absolutely positioned: put it first inside a
 * `relative overflow-hidden` parent. Nothing renders until a colour is found, so failures are invisible.
 */
export function ArtGlow({ url, x = "20%", y = "0%", className = "" }: { url: string | null | undefined; x?: string; y?: string; className?: string }) {
  const [rgb, setRgb] = useState<string | null>(() => (url ? (cache.get(url) ?? null) : null));

  useEffect(() => {
    if (!url) return setRgb(null);
    if (cache.has(url)) return setRgb(cache.get(url) ?? null);
    let live = true;
    sample(url).then((c) => {
      cache.set(url, c);
      if (live) setRgb(c);
    });
    return () => {
      live = false;
    };
  }, [url]);

  return (
    <div
      aria-hidden
      className={`art-glow ${className}`}
      data-ready={rgb ? "" : undefined}
      style={{ "--glow": rgb ?? "0 0 0", "--glow-x": x, "--glow-y": y } as React.CSSProperties}
    />
  );
}
