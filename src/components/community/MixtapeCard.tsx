import Link from "next/link";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { themeOf } from "@tunemate/core/community/shared";
import { Frame } from "../Frame";
import { Weave } from "../Weave";

/** A mixtape, in its own colours: the title, who it's from, and how it starts. */
export function MixtapeCard({ id, title, theme, creatorName, trackCount, covers, badge, footer }: { id: string; title: string; theme: string; creatorName: string; trackCount: number; covers: { art_url: string | null; title: string; artist: string }[]; badge?: string | null; footer?: React.ReactNode }) {
  return (
    <Link href={`/community/mixtapes/${id}`} className="group block h-full">
      <article className={`stock flex h-full flex-col overflow-hidden p-5 pt-[72px] pair-${pairOf(id)}`}>
        <span className="absolute inset-x-0 top-0 block h-[56px]">
          <Weave seed={id} cols={30} rows={3} />
        </span>
        <p className="flex min-h-[28px] items-center justify-between gap-3 text-[15px] text-ink-soft">
          <span className="truncate">{themeOf(theme).label}</span>
          {badge && <span className="shrink-0 bg-accent px-2.5 py-0.5 font-bold text-accent-on">{badge}</span>}
        </p>
        <h3 className="display mt-1 line-clamp-3 break-words text-[39px] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{title}</h3>
        <p className="mt-1 text-[16px] text-ink-soft">
          from {creatorName}, {trackCount} songs
        </p>
        <div className="mt-5 grid grid-cols-4 gap-2" aria-hidden>
          {covers.slice(0, 4).map((c, i) => (
            <Frame key={i} url={c.art_url} seed={c.title + c.artist} label={c.title} />
          ))}
        </div>
        {footer && <p className="mt-3 text-[15px] text-ink-soft">{footer}</p>}
      </article>
    </Link>
  );
}
