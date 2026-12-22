import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { embedUrlFor } from "@/lib/music/providers";
import { formatDuration, formatTotalDuration } from "@tunemate/core/format";
import { isUuid } from "@tunemate/core/validate";
import { CoverArt, Avatar } from "@/components/Art";
import { PlatformBadge } from "@/components/PlatformBadge";
import { PlaylistOwnerActions } from "./PlaylistOwnerActions";
import type { Platform } from "@tunemate/core/music/types";
import { Wall } from "@/components/Wall";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { PlayButton } from "@/components/PlayButton";
import { videoId } from "@/lib/player";
import { ArtZoom } from "@/components/ArtZoom";

interface TrackRow {
  position: number;
  tracks: {
    id: string;
    name: string;
    album: string | null;
    album_art_url: string | null;
    duration_ms: number | null;
    url: string | null;
    track_artists: { position: number; artists: { name: string } | null }[];
  } | null;
}

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase, user } = await requireUser();

  // RLS only returns this if it's yours, or visible and the owner is viewable.
  const { data: playlist } = await supabase
    .from("playlists")
    .select("id, user_id, platform, external_id, url, title, description, cover_url, owner_name, track_count, hidden, include_in_analysis, fetched_at, profiles(display_name, avatar_url)")
    .eq("id", id)
    .maybeSingle();
  if (!playlist) notFound();

  const { data: rows } = await supabase
    .from("playlist_tracks")
    .select("position, tracks(id, name, album, album_art_url, duration_ms, url, track_artists(position, artists(name)))")
    .eq("playlist_id", id)
    .order("position")
    .returns<TrackRow[]>();

  const tracks = (rows ?? []).filter((r) => r.tracks);
  const totalMs = tracks.reduce((s, r) => s + (r.tracks?.duration_ms ?? 0), 0);
  const isOwner = playlist.user_id === user.id;
  const owner = playlist.profiles as unknown as { display_name: string; avatar_url: string | null } | null;
  // Songs with a YouTube video play in the docked player; the platform's own player is there for everything else.
  const playable = tracks.some((r) => videoId(r.tracks!.url, r.tracks!.album_art_url));
  const embed = embedUrlFor(playlist.platform as Platform, playlist.external_id);

  return (
    <div className="space-y-12">
      <header className={`stock bleed top pb-10 pair-${pairOf(playlist.id)}`}>
        <Wall art={tracks.map((r) => r.tracks!.album_art_url).filter((u) => u !== playlist.cover_url)} seed={playlist.id} />
        <Link href={isOwner ? "/playlists" : `/u/${playlist.user_id}`} className="link text-[16px]">
          {isOwner ? "All your playlists" : `Back to ${owner?.display_name ?? "their profile"}`}
        </Link>
        <div className="mt-6 flex flex-wrap items-end gap-x-9 gap-y-6">
          <ArtZoom url={playlist.cover_url} seed={playlist.id} label={playlist.title} alt={`${playlist.title} cover`} caption={playlist.title} className="w-48 rounded-art sm:w-64" />
          <div className="min-w-0 flex-1 basis-[320px]">
            <h1 className={`display line-clamp-4 break-words ${playlist.title.length > 34 ? "text-[44px] sm:text-[64px]" : "text-[55px] sm:text-[88px]"}`}>{playlist.title}</h1>
            {playlist.description && <p className="mt-3 line-clamp-3 max-w-[60ch] text-[17px] leading-snug text-ink-soft">{playlist.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[16px] text-ink-soft">
              {!isOwner && owner && (
                <Link href={`/u/${playlist.user_id}`} className="flex items-center gap-2 font-bold text-ink hover:underline">
                  <Avatar url={owner.avatar_url} name={owner.display_name} seed={playlist.user_id} className="h-8 w-8 text-[15px]" />
                  {owner.display_name}
                </Link>
              )}
              <PlatformBadge platform={playlist.platform} />
              <span>{playlist.track_count} songs</span>
              {totalMs > 0 && <span>{formatTotalDuration(totalMs)}</span>}
              {playlist.track_count > tracks.length && <span>first {tracks.length} imported</span>}
            </div>
            {isOwner && (
              <div className="mt-5">
                <PlaylistOwnerActions playlistId={playlist.id} hidden={playlist.hidden} included={playlist.include_in_analysis !== false} canRefresh={playlist.platform !== "demo"} />
              </div>
            )}
          </div>
        </div>
      </header>

      {embed && !playable && (
        <section aria-label="Player" className="overflow-hidden rounded-card bg-black">
          <iframe
            src={embed}
            title={`${playlist.title} player`}
            className="w-full"
            style={playlist.platform === "youtube" ? { aspectRatio: "16 / 9", maxHeight: 520 } : { height: 352 }}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </section>
      )}

      <section aria-labelledby="songs-heading">
        <h2 id="songs-heading" className="sr-only">
          Songs
        </h2>
        <ol data-queue className="lg:columns-2 lg:gap-x-12">
          {tracks.map((r, i) => {
            const t = r.tracks!;
            const artists = [...t.track_artists]
              .sort((a, b) => a.position - b.position)
              .map((a) => a.artists?.name)
              .filter(Boolean)
              .join(", ");
            return (
              <li key={`${r.position}-${t.id}`} className="row group break-inside-avoid">
                <span className="w-7 shrink-0 text-center text-[15px] tabular-nums text-ink-muted">{i + 1}</span>
                <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-art">
                  <CoverArt url={t.album_art_url} seed={t.album ?? t.name} className="h-full w-full" />
                  <PlayButton variant="cover" song={{ title: t.name, artist: artists, art: t.album_art_url, url: t.url }} />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  {t.url ? (
                    <a href={t.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 text-[16px] font-semibold hover:underline">
                      {t.name}
                    </a>
                  ) : (
                    <p className="line-clamp-2 text-[16px] font-semibold">{t.name}</p>
                  )}
                  <p className="mt-0.5 truncate text-[15px] text-ink-muted" title={t.album ?? undefined}>
                    {artists}
                  </p>
                </div>
                <span className="text-[15px] tabular-nums text-ink-muted">{formatDuration(t.duration_ms)}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
