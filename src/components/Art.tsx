/* eslint-disable @next/next/no-img-element */
import { initials } from "@tunemate/core/format";

/** Song art at small sizes, in whatever shape the caller gives it. For large art use <Frame>. */
export function CoverArt({ url, seed, alt = "", className = "", label }: { url: string | null | undefined; seed: string; alt?: string; className?: string; label?: string }) {
  if (url) {
    return (
      <span className={`duo ${className}`}>
        <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer" />
      </span>
    );
  }
  return (
    <div role={alt ? "img" : undefined} aria-label={alt || undefined} className={`grid place-items-center overflow-hidden bg-paper-dark text-accent ${className}`}>
      <span aria-hidden={!!alt} className={`headline ${label ? "line-clamp-3 px-[8%] text-center text-[0.85em]" : "text-[1.2em]"}`}>
        {label ?? [...seed.trim()][0]?.toUpperCase()}
      </span>
    </div>
  );
}

const FILL = ["bg-accent text-accent-on", "bg-paper-dark text-accent", "bg-ink text-paper"];

/** A member: round, so people never look like covers. Their picture in the page's ink, or their initials. */
export function Avatar({ url, name, seed, className = "h-10 w-10" }: { url: string | null | undefined; name: string; seed: string; className?: string }) {
  if (url) {
    return (
      <span className={`duo shrink-0 rounded-full ${className}`}>
        <img src={url} alt="" referrerPolicy="no-referrer" />
      </span>
    );
  }
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center overflow-hidden rounded-full font-extrabold tracking-tight ${FILL[[...seed].reduce((n, c) => n + c.charCodeAt(0), 0) % FILL.length]} ${className}`}>
      <span className="text-[0.86em]">{initials(name)}</span>
    </span>
  );
}
