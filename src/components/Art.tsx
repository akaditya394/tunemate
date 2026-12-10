/* eslint-disable @next/next/no-img-element */
import { risoFor, initials } from "@tunemate/core/format";

/** Album/playlist art. Without an image it prints a riso-colored, halftoned "homemade sleeve". */
export function CoverArt({
  url,
  seed,
  alt = "",
  className = "",
  label,
}: {
  url: string | null | undefined;
  seed: string;
  alt?: string;
  className?: string;
  label?: string;
}) {
  if (url) {
    return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} referrerPolicy="no-referrer" />;
  }
  const { bg, fg } = risoFor(seed);
  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      className={`relative grid place-items-center overflow-hidden ${className}`}
      style={{ background: bg, color: fg }}
    >
      <div className="halftone absolute inset-0 opacity-70" aria-hidden />
      {label ? (
        <span className="headline relative line-clamp-3 px-[8%] text-center text-[0.85em]">{label}</span>
      ) : (
        <svg viewBox="0 0 24 24" className="relative h-1/2 w-1/2" aria-hidden>
          <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".9" />
          <circle cx="12" cy="12" r="3.2" fill={bg} />
          <circle cx="12" cy="12" r="0.9" fill="currentColor" />
        </svg>
      )}
    </div>
  );
}

export function Avatar({
  url,
  name,
  seed,
  className = "h-10 w-10",
}: {
  url: string | null | undefined;
  name: string;
  seed: string;
  className?: string;
}) {
  if (url) {
    return <img src={url} alt="" className={`shrink-0 rounded-full border-[1.5px] border-ink object-cover ${className}`} referrerPolicy="no-referrer" />;
  }
  const { bg, fg } = risoFor(seed);
  return (
    <div
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full border-[1.5px] border-ink font-display text-sm tracking-wide ${className}`}
      style={{ background: bg, color: fg }}
    >
      {initials(name)}
    </div>
  );
}
