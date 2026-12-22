import type { ArtItem } from "./ArtMosaic";
import { Wall } from "./Wall";

/** The top of a page: a poster with its title, and the page's artwork beside it. `pair` gives it its own colours. */
export function PageHeader({ lines, standfirst, children, art = [], pair }: { lines: string[]; standfirst?: React.ReactNode; children?: React.ReactNode; art?: ArtItem[]; pair?: number }) {
  const lit = art.filter((a) => a.url);
  return (
    <header className={`stock bleed top flex flex-col justify-end pb-10 md:pb-14 ${pair === undefined ? "" : `pair-${pair}`}`}>
      <Wall art={[lit[0]?.url, lit[1]?.url]} seed={lines.join(" ")} />
      <h1 className="display text-[58px] sm:text-[93px] lg:text-[111px]">{lines.join(" ")}</h1>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        {standfirst && <p className="max-w-[44ch] text-[17px] leading-snug text-ink-soft sm:text-[19px]">{standfirst}</p>}
        {children}
      </div>
    </header>
  );
}
