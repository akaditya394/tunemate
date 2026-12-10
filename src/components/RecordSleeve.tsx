import Link from "next/link";
import { CoverArt } from "./Art";
import { PlatformBadge } from "./PlatformBadge";

/** A playlist shown as a sleeve with the record peeking out; the record slides further on hover. */
export function RecordSleeve({
  href,
  id,
  title,
  coverUrl,
  platform,
  trackCount,
  hidden,
  excluded,
}: {
  href: string;
  id: string;
  title: string;
  coverUrl: string | null;
  platform: string;
  trackCount: number;
  hidden?: boolean;
  excluded?: boolean;
}) {
  return (
    <Link href={href} className="group block">
      <div className="relative mr-[14%]">
        <div
          className="absolute inset-y-[4%] left-[12%] aspect-square rounded-full bg-vinyl transition-transform duration-700 ease-out group-hover:translate-x-[30%] group-hover:rotate-[160deg]"
          aria-hidden
        >
          <div className="absolute inset-[10%] rounded-full border border-ink-soft" />
          <div className="absolute inset-[20%] rounded-full border border-ink-soft" />
          <div className="absolute inset-[34%] overflow-hidden rounded-full">
            <CoverArt url={coverUrl} seed={id} className="h-full w-full" />
          </div>
          <div className="absolute inset-[47%] rounded-full bg-paper" />
        </div>
        <div className="relative border-[1.5px] border-ink bg-paper-light transition-transform duration-500 ease-out group-hover:-rotate-1">
          <CoverArt url={coverUrl} seed={id} label={coverUrl ? undefined : title} className="aspect-square w-full text-2xl" />
          {hidden && (
            <span className="absolute left-2 top-2 -rotate-3 border-[1.5px] border-ink bg-riso-yellow px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
              Hidden
            </span>
          )}
          {excluded && (
            <span className="absolute bottom-2 right-2 rotate-2 border-[1.5px] border-ink bg-paper px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
              Not analysed
            </span>
          )}
        </div>
      </div>
      <div className="mt-3 truncate font-semibold group-hover:text-riso-red">{title}</div>
      <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-ink-muted">
        <PlatformBadge platform={platform} />
        {trackCount} tracks
      </div>
    </Link>
  );
}
