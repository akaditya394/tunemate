import type { ArtItem } from "./ArtMosaic";
import { Light } from "./Light";

/** The top of a page: its title, with the artwork on it printed big beside it. */
export function PageHeader({ lines, standfirst, children, art = [] }: { lines: string[]; standfirst?: React.ReactNode; children?: React.ReactNode; art?: ArtItem[] }) {
  const lit = art.filter((a) => a.url);
  return (
    <header className="stock bleed top pb-10 md:pb-14">
      <Light left={lit[0]?.url} right={lit[1]?.url} />
      <h1 className="display text-[40px] sm:text-[64px] lg:text-[76px]">{lines.join(" ")}</h1>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        {standfirst && <p className="max-w-[44ch] text-[17px] leading-snug text-ink-soft sm:text-[19px]">{standfirst}</p>}
        {children}
      </div>
    </header>
  );
}
