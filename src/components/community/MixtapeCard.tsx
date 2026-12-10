import Link from "next/link";
import { CoverArt } from "@/components/Art";
import { themeOf } from "@tunemate/core/community/shared";

/** A mixtape printed as a cassette: theme-coloured shell, a hand-written label, the first covers in the window. */
export function MixtapeCard({
  id,
  title,
  theme,
  creatorName,
  trackCount,
  covers,
  badge,
  footer,
}: {
  id: string;
  title: string;
  theme: string;
  creatorName: string;
  trackCount: number;
  covers: { art_url: string | null; title: string; artist: string }[];
  badge?: string | null;
  footer?: React.ReactNode;
}) {
  const t = themeOf(theme);
  return (
    <Link
      href={`/community/mixtapes/${id}`}
      className="group block transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:rotate-[-0.6deg]"
    >
      <article className={`relative overflow-hidden rounded-[10px] border-[1.5px] border-ink p-3 shadow-[3px_3px_0_rgb(var(--rule))] transition-shadow duration-300 group-hover:shadow-[6px_6px_0_rgb(var(--rule))] ${t.bg}`}>
        <div className="halftone pointer-events-none absolute inset-0 opacity-25" aria-hidden />
        {badge && (
          <span className="absolute right-3 top-3 z-10 -rotate-6 rounded-full border-[1.5px] border-ink bg-paper-light px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
            {badge}
          </span>
        )}
        {/* Label */}
        <div className="relative rounded-[4px] border-[1.5px] border-ink bg-cream px-3 pb-2 pt-2.5 text-vinyl">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-vinyl/60">
            {t.emoji} {t.label}
          </p>
          <h3 className="mt-0.5 line-clamp-2 font-hand text-[26px] font-bold leading-[1.05]">{title}</h3>
          {/* Window with reels and covers */}
          <div className="mt-2 flex items-center gap-2 rounded-full border-[1.5px] border-vinyl bg-vinyl/90 px-2 py-1.5">
            <Reel />
            <div className="flex flex-1 justify-center -space-x-2">
              {covers.slice(0, 4).map((c, i) => (
                <CoverArt key={i} url={c.art_url} seed={c.title + c.artist} className="h-7 w-7 rounded-[2px] border border-cream" />
              ))}
            </div>
            <Reel />
          </div>
        </div>
        <div className={`relative mt-2 flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${t.fg}`}>
          <span className="truncate">from {creatorName}</span>
          <span className="shrink-0">{trackCount} tracks · side A</span>
        </div>
        {footer && <div className={`relative mt-1.5 ${t.fg}`}>{footer}</div>}
      </article>
    </Link>
  );
}

function Reel() {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-cream/80 transition-transform duration-700 ease-out group-hover:rotate-[220deg]" aria-hidden>
      <span className="h-2 w-2 rounded-full bg-cream/80" />
    </span>
  );
}
