import Link from "next/link";
import type { Author, SongSnap } from "@tunemate/core/community/shared";
import { Avatar, CoverArt } from "@/components/Art";

/** A shared song. Removed songs keep their title and artist but lose the play link. */
export function SongRow({ song, index, size = "md", children }: { song: SongSnap; index?: number; size?: "sm" | "md"; children?: React.ReactNode }) {
  const art = size === "sm" ? "h-10 w-10" : "h-12 w-12";
  return (
    <div className="flex items-center gap-3">
      {index !== undefined && <span className="w-6 shrink-0 text-center font-mono text-[11px] font-bold text-riso-red">{String(index + 1).padStart(2, "0")}</span>}
      <CoverArt url={song.art_url} seed={song.title + song.artist} className={`${art} shrink-0 rounded-[2px] border-[1.5px] border-ink`} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold leading-tight">{song.title}</p>
        <p className="truncate font-serif text-[14px] italic text-ink-muted">by {song.artist}</p>
        {children}
      </div>
      <PlayLink song={song} />
    </div>
  );
}

export function PlayLink({ song, big = false }: { song: SongSnap; big?: boolean }) {
  if (!song.url) {
    return (
      <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ink-faint" title="This song is no longer available to play">
        Unavailable
      </span>
    );
  }
  return (
    <a
      href={song.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Play ${song.title} by ${song.artist}`}
      className={`grid shrink-0 place-items-center rounded-full border-[1.5px] border-ink bg-riso-red text-cream transition-transform duration-200 ease-out hover:scale-110 active:scale-95 ${big ? "h-12 w-12" : "h-9 w-9"}`}
    >
      <svg viewBox="0 0 24 24" className={big ? "h-5 w-5" : "h-4 w-4"} fill="currentColor" aria-hidden>
        <path d="M8 5v14l11-7z" />
      </svg>
    </a>
  );
}

export function Byline({ author, when, className = "" }: { author: Author; when?: string; className?: string }) {
  const name = <span className="font-semibold">{author.display_name}</span>;
  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`}>
      <Avatar url={author.avatar_url} name={author.display_name} seed={author.id} className="h-7 w-7 text-[10px]" />
      <span className="min-w-0 truncate text-sm">
        {author.linkable ? (
          <Link href={`/u/${author.id}`} className="hover:text-riso-red">
            {name}
          </Link>
        ) : (
          name
        )}
        {when && <span className="ml-1.5 font-mono text-[11px] text-ink-muted">· {when}</span>}
      </span>
    </div>
  );
}
