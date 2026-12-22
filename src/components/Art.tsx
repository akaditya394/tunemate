/* eslint-disable @next/next/no-img-element */
import { initials } from "@tunemate/core/format";
import { glowFor } from "@tunemate/core/tokens/stage";
import { glowVars } from "@/lib/inks";

/** Song art at small sizes, in whatever shape the caller gives it. For large art use <Frame>. */
export function CoverArt({ url, seed, alt = "", className = "", label }: { url: string | null | undefined; seed: string; alt?: string; className?: string; label?: string }) {
  if (url) {
    return <img src={url} alt={alt} loading="lazy" className={`rounded-art object-cover ${className}`} referrerPolicy="no-referrer" />;
  }
  return (
    <div role={alt ? "img" : undefined} aria-label={alt || undefined} className={`stock grid place-items-center overflow-hidden !rounded-art ${className}`} style={glowVars(glowFor(seed))}>
      <span aria-hidden={!!alt} className={`headline ${label ? "line-clamp-3 px-[8%] text-center text-[0.85em]" : "text-[1.2em]"}`}>
        {label ?? [...seed.trim()][0]?.toUpperCase()}
      </span>
    </div>
  );
}

/** A member: round, so people never look like covers. Their picture, or initials on their own light. */
export function Avatar({ url, name, seed, className = "h-10 w-10" }: { url: string | null | undefined; name: string; seed: string; className?: string }) {
  if (url) {
    return <img src={url} alt="" className={`shrink-0 rounded-full bg-paper-dark object-cover ${className}`} referrerPolicy="no-referrer" />;
  }
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center overflow-hidden rounded-full font-bold tracking-tight text-white ${className}`} style={{ ...glowVars(glowFor(seed)), backgroundColor: "rgb(var(--glow))" }}>
      <span className="text-[0.86em]">{initials(name)}</span>
    </span>
  );
}
