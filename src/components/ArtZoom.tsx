"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CoverArt } from "./Art";

/**
 * Artwork you can tap to see big. The thumbnail is a button; the enlarged sleeve opens over a blurred page
 * and closes on Escape, a tap outside, or the close button. Focus returns to the thumbnail afterwards.
 */
export function ArtZoom({
  url,
  seed,
  alt,
  label,
  caption,
  className = "",
}: {
  url: string | null | undefined;
  seed: string;
  alt: string;
  label?: string;
  caption?: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const thumb = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    thumb.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  // A placeholder sleeve has nothing more to show at a larger size.
  if (!url) return <CoverArt url={url} seed={seed} alt={alt} label={label} className={className} />;

  return (
    <>
      <button
        ref={thumb}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Enlarge artwork: ${alt}`}
        className={`group/zoom relative block cursor-zoom-in overflow-hidden ${className}`}
      >
        <CoverArt url={url} seed={seed} alt={alt} className="h-full w-full transition-transform duration-500 ease-out group-hover/zoom:scale-[1.04]" />
        <span className="absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover/zoom:opacity-100" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
        </span>
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            className="fixed inset-0 z-[60] grid animate-fade-in place-items-center bg-black/75 p-5 backdrop-blur-md"
            onClick={close}
          >
            <figure className="w-full max-w-[min(88vw,640px)] animate-zoom-in" onClick={(e) => e.stopPropagation()}>
              <img src={url} alt={alt} referrerPolicy="no-referrer" className="aspect-square w-full rounded-art object-cover shadow-art" />
              {caption && <figcaption className="mt-3 text-center font-serif text-lg italic text-white/85">{caption}</figcaption>}
            </figure>
            <button
              ref={closeBtn}
              type="button"
              onClick={close}
              className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
              aria-label="Close artwork"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
