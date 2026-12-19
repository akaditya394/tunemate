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
          className="absolute inset-y-[4%] left-[22%] aspect-square rounded-full bg-vinyl ring-1 ring-ink/15 transition-transform duration-500 ease-out group-hover:translate-x-[6%] group-hover:rotate-[120deg]"
          aria-hidden
        >
          <div className="absolute inset-[10%] rounded-full border border-ink-soft" />
          <div className="absolute inset-[20%] rounded-full border border-ink-soft" />
          <div className="absolute inset-[34%] overflow-hidden rounded-full">
            <CoverArt url={coverUrl} seed={id} className="h-full w-full" />
          </div>
          <div className="absolute inset-[47%] rounded-full bg-paper" />
        </div>
        <div className="relative overflow-hidden rounded-art bg-paper-light">
          <CoverArt url={coverUrl} seed={id} label={coverUrl ? undefined : title} className="aspect-square w-full text-2xl" />
          {hidden && (
            <span className="absolute left-2 top-2 rounded-full bg-riso-yellow px-2.5 py-0.5 text-[13px] font-semibold text-vinyl">
              Hidden
            </span>
          )}
          {excluded && (
            <span className="absolute bottom-2 right-2 rounded-full bg-paper px-2.5 py-0.5 text-[13px] font-semibold">
              Not analysed
            </span>
          )}
        </div>
      </div>
      <div className="mt-3 truncate font-semibold group-hover:text-riso-red">{title}</div>
      <div className="mt-1 flex items-center gap-2 text-[13px] text-ink-muted">
        <PlatformBadge platform={platform} />
        {trackCount} tracks
      </div>
    </Link>
  );
}
