import { ArtMosaic } from "@/components/ArtMosaic";
import { themeOf } from "@tunemate/core/community/shared";

/**
 * A cassette J-card: the folded paper insert in a tape case. Front panel in the tape's theme colour with its
 * own songs' artwork, and a spine with the title running down it. Every tape's cover is made from its tracks,
 * so no two look the same.
 */
export function JCard({
  title,
  theme,
  from,
  covers,
  className = "",
}: {
  title: string;
  theme: string;
  from: string;
  covers: { art_url: string | null; title: string; artist: string }[];
  className?: string;
}) {
  const t = themeOf(theme);
  const art = covers.map((c) => ({ url: c.art_url, seed: c.title + c.artist })).filter((a) => a.url);
  return (
    <div className={`flex overflow-hidden rounded-[6px] border-[1.5px] border-ink shadow-art ${className}`}>
      {/* Spine */}
      <div className={`relative flex w-9 shrink-0 items-center justify-center border-r-[1.5px] border-ink/40 ${t.bg} ${t.fg}`}>
        <div className="halftone absolute inset-0 opacity-25" aria-hidden />
        <span className="relative max-h-full truncate font-mono text-[10px] font-bold uppercase tracking-[0.2em] [writing-mode:vertical-rl] rotate-180">
          {title}
        </span>
      </div>
      {/* Front panel */}
      <div className={`relative flex min-w-0 flex-1 flex-col p-3 ${t.bg} ${t.fg}`}>
        <div className="halftone absolute inset-0 opacity-20" aria-hidden />
        <div className="relative flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-[0.2em] opacity-80">
          <span>
            {t.emoji} {t.label}
          </span>
          <span>C-{Math.max(30, Math.ceil(covers.length * 4 / 10) * 10)}</span>
        </div>
        <div className="relative mt-2 overflow-hidden rounded-[3px] border-[1.5px] border-ink/60">
          {art.length ? (
            <ArtMosaic items={art} />
          ) : (
            <div className="grid aspect-square place-items-center bg-cream/90 font-hand text-3xl text-vinyl">side A</div>
          )}
        </div>
        <p className="relative mt-2.5 line-clamp-2 font-hand text-[26px] font-bold leading-[1]">{title}</p>
        <p className="relative mt-1 truncate font-mono text-[10px] font-semibold uppercase tracking-[0.14em] opacity-80">a tape from {from}</p>
      </div>
    </div>
  );
}
