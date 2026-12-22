import type { ArtItem } from "./ArtMosaic";
import { Light } from "./Light";

/** The top of a page: its title, lit from behind by the artwork on it (or by the room's own light). */
export function PageHeader({ lines, standfirst, children, art = [] }: { lines: string[]; standfirst?: React.ReactNode; children?: React.ReactNode; art?: ArtItem[] }) {
  const lit = art.filter((a) => a.url);
  return (
    <header className="stock bleed top pb-10 md:pb-14">
      <Light left={lit[0]?.url} right={lit[1]?.url} />
      <h1 className="display max-w-[20ch] text-[38px] sm:text-[60px]">{lines.join(" ")}</h1>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        {standfirst && <p className="max-w-[52ch] text-[17px] leading-snug text-ink-soft sm:text-[19px]">{standfirst}</p>}
        {children}
      </div>
    </header>
  );
}
