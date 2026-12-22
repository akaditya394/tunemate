import Link from "next/link";
import type { Author, SongSnap } from "@tunemate/core/community/shared";
import { videoId } from "@/lib/player";
import { Avatar, CoverArt } from "@/components/Art";
import { PlayButton, PlayIcon } from "@/components/PlayButton";

/** One line in a list of songs. The cover plays it here; songs from other services link out instead. */
export function SongRow({ song, index, size = "md", children }: { song: Omit<SongSnap, "track_id">; index?: number; size?: "sm" | "md"; children?: React.ReactNode }) {
  const here = !!videoId(song.url, song.art_url);
  return (
    <div className="row group">
      {index !== undefined && <span className="w-6 shrink-0 text-center text-[15px] tabular-nums text-ink-muted">{index + 1}</span>}
      <span className={`relative block shrink-0 overflow-hidden rounded-art ${size === "sm" ? "h-12 w-12" : "h-14 w-14"}`}>
        <CoverArt url={song.art_url} seed={song.title + song.artist} className="h-full w-full" />
        {here && <PlayButton variant="cover" song={{ title: song.title, artist: song.artist, art: song.art_url, url: song.url }} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="song-title line-clamp-2 text-[16px] font-semibold leading-tight">{song.title}</p>
        <p className="mt-0.5 truncate text-[15px] text-ink-muted">{song.artist}</p>
        {children}
      </div>
      {!here && <PlayLink song={song} />}
    </div>
  );
}

export function PlayLink({ song, big = false }: { song: Omit<SongSnap, "track_id">; big?: boolean }) {
  if (videoId(song.url, song.art_url)) return <PlayButton variant={big ? "big" : "round"} song={{ title: song.title, artist: song.artist, art: song.art_url, url: song.url }} />;
  if (!song.url) {
    return (
      <span className="shrink-0 text-[15px] text-ink-muted" title="This song is no longer available to play">
        Unavailable
      </span>
    );
  }
  return (
    <a href={song.url} target="_blank" rel="noopener noreferrer" aria-label={`Play ${song.title} by ${song.artist}`} className={`grid shrink-0 place-items-center rounded-full bg-ink text-paper transition-transform duration-150 ease-out hover:scale-105 active:scale-95 ${big ? "h-14 w-14" : "h-10 w-10"}`}>
      <PlayIcon className={big ? "h-7 w-7" : "h-5 w-5"} />
    </a>
  );
}

export function Byline({ author, when, className = "" }: { author: Author; when?: string; className?: string }) {
  const name = <span className="font-bold">{author.display_name}</span>;
  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
      <Avatar url={author.avatar_url} name={author.display_name} seed={author.id} className="h-8 w-8 text-[15px]" />
      <span className="min-w-0 truncate text-[15px]">
        {author.linkable ? (
          <Link href={`/u/${author.id}`} className="hover:underline hover:underline-offset-4">
            {name}
          </Link>
        ) : (
          name
        )}
        {when && <span className="ml-1.5 text-ink-muted">{when}</span>}
      </span>
    </div>
  );
}
