/* eslint-disable @next/next/no-img-element */
import { pairOf } from "@tunemate/core/tokens/tiles";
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
    <div role={alt ? "img" : undefined} aria-label={alt || undefined} className={`grid place-items-center overflow-hidden bg-[rgb(var(--pop))] text-vinyl pair-${pairOf(seed)} ${className}`}>
      <span aria-hidden={!!alt} className={`headline ${label ? "line-clamp-3 px-[8%] text-center text-[0.85em]" : "text-[1.2em]"}`}>
        {label ?? [...seed.trim()][0]?.toUpperCase()}
      </span>
    </div>
  );
}

/** A member: round, so people never look like covers. Their picture, or their initials in their own colours. */
export function Avatar({ url, name, seed, className = "h-10 w-10" }: { url: string | null | undefined; name: string; seed: string; className?: string }) {
  if (url) {
    return (
      <span className={`duo shrink-0 rounded-full ${className}`}>
        <img src={url} alt="" referrerPolicy="no-referrer" />
      </span>
    );
  }
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center overflow-hidden rounded-full font-extrabold tracking-tight initials pair-${pairOf(seed)} ${className}`}>
      <span className="text-[0.86em]">{initials(name)}</span>
    </span>
  );
}
