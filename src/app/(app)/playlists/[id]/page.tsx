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
import { ArtGlow } from "@/components/ArtGlow";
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
  const embed = embedUrlFor(playlist.platform as Platform, playlist.external_id);

  const half = Math.ceil(tracks.length / 2);

  return (
    <div className="space-y-10">
      <Link href={isOwner ? "/playlists" : `/u/${playlist.user_id}`} className="-my-2 inline-block py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted hover:text-riso-red">
        ← Back to the {isOwner ? "crate" : "profile"}
      </Link>

      <section className="relative -mx-4 flex flex-col gap-8 overflow-hidden px-4 py-6 sm:flex-row sm:items-end md:-mx-6 md:px-6">
        <ArtGlow url={playlist.cover_url} x="15%" y="60%" />
        <div className="group relative w-52 shrink-0 sm:w-60">
          <div className="absolute inset-y-[3%] left-[30%] aspect-square rounded-full bg-vinyl transition-transform duration-700 ease-out group-hover:translate-x-[12%] group-hover:rotate-[90deg]" aria-hidden style={{ backgroundImage: "repeating-radial-gradient(circle, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 4px)" }}>
            <div className="absolute inset-[12%] rounded-full border border-ink-soft" />
            <div className="absolute inset-[24%] rounded-full border border-ink-soft" />
            <div className="absolute inset-[36%] rounded-full bg-riso-red" />
            <div className="absolute inset-[47%] rounded-full bg-paper" />
          </div>
          <ArtZoom
            url={playlist.cover_url}
            seed={playlist.id}
            label={playlist.cover_url ? undefined : playlist.title}
            alt={`${playlist.title} cover`}
            caption={playlist.title}
            className="relative aspect-square w-full -rotate-2 rounded-art border-[1.5px] border-ink text-3xl shadow-art transition-transform duration-500 ease-out group-hover:rotate-0"
          />
        </div>
        <div className="relative min-w-0 space-y-3 sm:pl-10">
          <PlatformBadge platform={playlist.platform} />
          <h1 className="headline text-[44px] sm:text-[64px]">{playlist.title}</h1>
          {playlist.description && <p className="line-clamp-2 font-serif text-[17px] italic text-ink-soft">{playlist.description}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] uppercase tracking-[0.08em] text-ink-soft">
            {!isOwner && owner && (
              <Link href={`/u/${playlist.user_id}`} className="flex items-center gap-2 font-semibold normal-case tracking-normal text-ink hover:text-riso-red">
                <Avatar url={owner.avatar_url} name={owner.display_name} seed={playlist.user_id} className="h-6 w-6 text-[10px]" />
                {owner.display_name}
              </Link>
            )}
            <span>{playlist.track_count} tracks</span>
            {totalMs > 0 && <span className="text-ink-muted">· {formatTotalDuration(totalMs)}</span>}
            {playlist.track_count > tracks.length && <span className="text-ink-muted">· first {tracks.length} imported</span>}
          </div>
          {isOwner && (
            <PlaylistOwnerActions
              playlistId={playlist.id}
              hidden={playlist.hidden}
              included={playlist.include_in_analysis !== false}
              canRefresh={playlist.platform !== "demo"}
            />
          )}
        </div>
      </section>

      {embed && (
        <section aria-label="Player" className="overflow-hidden rounded-card border-[1.5px] border-ink bg-ink shadow-art dark:border-white/10 dark:bg-white/[0.04] dark:backdrop-blur-xl">
          <iframe
            src={embed}
            title={`${playlist.title} player`}
            className="w-full"
            style={{ height: playlist.platform === "youtube" ? 315 : 352 }}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </section>
      )}

      <section className="sheet overflow-hidden">
        <div className="flex items-baseline justify-between border-b-[1.5px] border-ink px-5 py-3">
          <h2 className="headline text-3xl">Tracklist</h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">Side A / Side B</span>
        </div>
        <ol className="scroll-thin sm:max-h-[70vh] sm:overflow-y-auto">
          {tracks.map((r, i) => {
            const t = r.tracks!;
            const artists = [...t.track_artists]
              .sort((a, b) => a.position - b.position)
              .map((a) => a.artists?.name)
              .filter(Boolean)
              .join(", ");
            const side = i < half ? "A" : "B";
            const num = i < half ? i + 1 : i - half + 1;
            return (
              <li key={`${r.position}-${t.id}`}>
                {i === half && tracks.length > 1 && (
                  <div className="flex items-center gap-3 bg-paper px-5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-riso-red">
                    <span>Flip it over</span>
                    <span className="rule-dashed flex-1 opacity-40" />
                  </div>
                )}
                <div className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 border-b border-ink/10 px-5 py-2.5 transition hover:bg-riso-yellow/40 dark:hover:bg-white/[0.04] sm:grid-cols-[2.5rem_1fr_1fr_auto]">
                  <span className="font-mono text-[12px] font-semibold tabular-nums text-ink-muted">
                    {side}
                    {num}
                  </span>
                  <div className="flex min-w-0 items-center gap-3">
                    <CoverArt url={t.album_art_url} seed={t.album ?? t.name} className="h-10 w-10 shrink-0 rounded-art shadow-lift" />
                    <div className="min-w-0">
                      {t.url ? (
                        <a href={t.url} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold hover:text-riso-red">
                          {t.name}
                        </a>
                      ) : (
                        <div className="truncate font-semibold">{t.name}</div>
                      )}
                      <div className="truncate font-serif text-[14px] italic text-ink-muted">{artists}</div>
                    </div>
                  </div>
                  <span className="hidden truncate text-sm text-ink-muted sm:block">{t.album ?? ""}</span>
                  <span className="font-mono text-[12px] tabular-nums text-ink-muted">{formatDuration(t.duration_ms)}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
