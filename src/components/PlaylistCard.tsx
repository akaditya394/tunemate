import Link from "next/link";
import { Frame } from "./Frame";
import { PlatformBadge } from "./PlatformBadge";

/** A playlist: its cover, title, and where it came from. */
export function PlaylistCard({ href, id, title, coverUrl, platform, trackCount, hidden, excluded }: { href: string; id: string; title: string; coverUrl: string | null; platform: string; trackCount: number; hidden?: boolean; excluded?: boolean }) {
  const flags = [hidden && "hidden", excluded && "not counted"].filter(Boolean).join(", ");
  return (
    <Link href={href} className="group block">
      <Frame url={coverUrl} seed={id} label={title} className="w-full transition-[filter] duration-200 group-hover:brightness-90" />
      <span className="mt-3 line-clamp-2 break-words text-[17px] font-bold leading-snug group-hover:underline group-hover:underline-offset-4">{title}</span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[15px] text-ink-muted">
        <PlatformBadge platform={platform} />
        <span>
          {trackCount} songs{flags && `, ${flags}`}
        </span>
      </span>
    </Link>
  );
}
