/**
 * Fetch a playlist from its platform and store it (plus tracks/artists) in the DB,
 * so pages never call platform APIs on load.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProvider, parsePlaylistUrl } from "./providers";
import type { NormalizedPlaylist } from "@tunemate/core/music/types";
import { ProviderError } from "@tunemate/core/music/types";
import { lookUpSongs } from "./open-data";
import { getYouTubeAccessToken } from "@/lib/youtube/oauth";
import type { TypedSong } from "@tunemate/core/music/song-list";
import { canonicalTrackKey, nameKey, normalizeGenre } from "@tunemate/core/music/normalize";

/** Max artist look-ups per import (one HTTP call each on Spotify). The rest get filled on later imports. */
const MAX_ARTIST_LOOKUPS = 200;

export async function importPlaylistFromUrl(userId: string, rawUrl: string) {
  const ref = parsePlaylistUrl(rawUrl);
  const provider = getProvider(ref.platform);
  if (!provider) throw new ProviderError("UNSUPPORTED", "Unsupported platform.");
  if (!provider.isConfigured()) {
    throw new ProviderError(
      "NOT_CONFIGURED",
      provider.platform === "spotify"
        ? "Spotify doesn't let apps like TuneMate read playlists anymore. Move it to YouTube Music first (steps below), then paste that link."
        : provider.platform === "apple"
          ? "TuneMate doesn't import Apple Music playlists. Move it to YouTube Music first (steps below), then paste that link."
          : `${provider.label} imports aren't switched on here yet. Try a YouTube or YouTube Music playlist link instead.`,
    );
  }
  const playlist = await provider.fetchPlaylist(ref.id, { userId });
  if (!playlist.tracks.length) {
    throw new ProviderError("NOT_FOUND", "That playlist has no playable tracks.");
  }
  return savePlaylist(createAdminClient(), userId, playlist, {
    // Private means only their connected account can reach it, so it has to go when they disconnect.
    source: playlist.isPrivate ? "account" : "link",
  });
}

/** Import (or re-sync) one playlist the user picked from a connected account. */
export async function importAccountPlaylist(userId: string, platform: "youtube", externalId: string) {
  const provider = getProvider(platform);
  if (!provider?.isConfigured()) throw new ProviderError("NOT_CONFIGURED", "YouTube account sign-in isn't switched on here yet.");
  // Their permission has to still stand: without it, what came from their account can't be kept.
  if (!(await getYouTubeAccessToken(userId))) {
    throw new ProviderError("NEEDS_USER_AUTH", "Your YouTube connection expired. Reconnect YouTube Music and try again.");
  }
  const playlist = await provider.fetchPlaylist(externalId, { userId });
  if (!playlist.tracks.length) throw new ProviderError("NOT_FOUND", `"${playlist.title}" has no playable tracks.`);
  return savePlaylist(createAdminClient(), userId, playlist, { source: "account" });
}

/** Save a list of songs the member typed. Details come from open data; pass `listId` to look an existing list up again. */
export async function importSongList(userId: string, title: string, songs: TypedSong[], listId: string = crypto.randomUUID()) {
  const details = await lookUpSongs(songs);
  // What a member typed stays theirs: only songs matched to a MusicBrainz id share a row between members.
  const own = (key: string) => `typed:${userId}:${key}`;
  const tracks = songs.map((s, i) => {
    const d = details[i];
    const name = d?.title ?? s.title;
    const artists = d
      ? d.artists.map((a) => ({ externalId: `mb:${a.id}`, name: a.name, genres: a.genres }))
      : [{ externalId: own(nameKey(s.artist) || s.artist.toLowerCase()), name: s.artist }];
    return {
      externalId: d ? `mb:${d.recordingId}` : own(canonicalTrackKey(s.title, s.artist)),
      name,
      album: null,
      albumArtUrl: null,
      durationMs: null,
      releaseYear: d?.year ?? null,
      isrc: null,
      // Just a search link, so the song can still be played. No YouTube API data is involved.
      url: `https://music.youtube.com/search?q=${encodeURIComponent(`${name} ${artists[0].name}`)}`,
      artists,
    };
  });
  const playlistId = await savePlaylist(createAdminClient(), userId, {
    platform: "manual",
    externalId: listId,
    url: "",
    title,
    description: null,
    coverUrl: null,
    ownerName: null,
    tracks,
    totalTracks: tracks.length,
  });
  return { playlistId, added: songs.length, recognised: details.filter(Boolean).length };
}

function chunk<T>(xs: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

export async function savePlaylist(
  db: SupabaseClient,
  userId: string,
  pl: NormalizedPlaylist,
  opts: { source?: "link" | "account" } = {},
): Promise<string> {
  const platform = pl.platform;
  const provider = getProvider(platform);
  // A playlist that's private on the platform starts out hidden from other members. Only on its first import:
  // after that, hiding or showing it is the member's own choice and a refresh mustn't undo it.
  const startHidden =
    pl.isPrivate &&
    !(await db.from("playlists").select("id").eq("user_id", userId).eq("platform", platform).eq("external_id", pl.externalId).maybeSingle()).data;

  // 1. Unique artists with any inline genres.
  const artistMap = new Map<string, { name: string; genres: Set<string>; imageUrl: string | null }>();
  for (const t of pl.tracks) {
    for (const a of t.artists) {
      const e = artistMap.get(a.externalId) ?? { name: a.name, genres: new Set<string>(), imageUrl: null };
      a.genres?.forEach((g) => e.genres.add(normalizeGenre(g)));
      if (a.imageUrl && !e.imageUrl) e.imageUrl = a.imageUrl;
      artistMap.set(a.externalId, e);
    }
  }
  const artistIds = [...artistMap.keys()];

  // 2. What we already know about them.
  const existing = new Map<string, { genres: string[]; image_url: string | null; details_fetched_at: string | null }>();
  for (const ids of chunk(artistIds, 150)) {
    const { data, error } = await db
      .from("artists")
      .select("external_id, genres, image_url, details_fetched_at")
      .eq("platform", platform)
      .in("external_id", ids);
    if (error) throw error;
    data?.forEach((r) => existing.set(r.external_id, r));
  }

  // 3. Look up genres/images for artists we haven't seen (Spotify).
  const toFetch = provider?.fetchArtistDetails
    ? artistIds.filter((id) => !existing.get(id)?.details_fetched_at).slice(0, MAX_ARTIST_LOOKUPS)
    : [];
  const details = toFetch.length ? await provider!.fetchArtistDetails!(toFetch) : new Map();
  const now = new Date().toISOString();

  const artistRows = artistIds.map((id) => {
    const a = artistMap.get(id)!;
    const prev = existing.get(id);
    const d = details.get(id);
    const genres = new Set([...(prev?.genres ?? []), ...a.genres, ...(d?.genres ?? []).map(normalizeGenre)]);
    return {
      platform,
      external_id: id,
      name: a.name,
      name_key: nameKey(a.name) || a.name.toLowerCase(),
      genres: [...genres],
      image_url: d?.imageUrl ?? a.imageUrl ?? prev?.image_url ?? null,
      details_fetched_at: d ? now : (prev?.details_fetched_at ?? null),
      fetched_at: now,
    };
  });
  const artistUuid = new Map<string, string>();
  for (const rows of chunk(artistRows, 300)) {
    const { data, error } = await db
      .from("artists")
      .upsert(rows, { onConflict: "platform,external_id" })
      .select("id, external_id");
    if (error) throw error;
    data?.forEach((r) => artistUuid.set(r.external_id, r.id));
  }

  // 4. Tracks.
  const uniqueTracks = [...new Map(pl.tracks.map((t) => [t.externalId, t])).values()];
  const trackUuid = new Map<string, string>();
  for (const rows of chunk(uniqueTracks, 300)) {
    const { data, error } = await db
      .from("tracks")
      .upsert(
        rows.map((t) => ({
          platform,
          external_id: t.externalId,
          name: t.name,
          album: t.album,
          album_art_url: t.albumArtUrl,
          duration_ms: t.durationMs,
          release_year: t.releaseYear,
          isrc: t.isrc,
          url: t.url,
          canonical_key: t.artists[0] ? canonicalTrackKey(t.name, t.artists[0].name) : null,
          genres: [...new Set((t.genres ?? []).map(normalizeGenre))].slice(0, 12),
          fetched_at: now,
        })),
        { onConflict: "platform,external_id" },
      )
      .select("id, external_id");
    if (error) throw error;
    data?.forEach((r) => trackUuid.set(r.external_id, r.id));
  }

  const links = uniqueTracks.flatMap((t) =>
    t.artists
      .map((a, i) => ({ track_id: trackUuid.get(t.externalId)!, artist_id: artistUuid.get(a.externalId)!, position: i }))
      .filter((l) => l.track_id && l.artist_id),
  );
  const dedupedLinks = [...new Map(links.map((l) => [`${l.track_id}:${l.artist_id}`, l])).values()];
  for (const rows of chunk(dedupedLinks, 500)) {
    const { error } = await db.from("track_artists").upsert(rows, { onConflict: "track_id,artist_id", ignoreDuplicates: true });
    if (error) throw error;
  }

  // 5. The playlist itself, then its ordered track list.
  const { data: plRow, error: plErr } = await db
    .from("playlists")
    .upsert(
      {
        user_id: userId,
        platform,
        external_id: pl.externalId,
        url: pl.url,
        title: pl.title.slice(0, 200),
        description: pl.description?.slice(0, 1000) ?? null,
        cover_url: pl.coverUrl,
        owner_name: pl.ownerName,
        track_count: pl.totalTracks,
        fetched_at: now,
        ...(opts.source ? { source: opts.source } : {}),
        ...(startHidden ? { hidden: true } : {}),
      },
      { onConflict: "user_id,platform,external_id" },
    )
    .select("id")
    .single();
  if (plErr) throw plErr;

  const { error: delErr } = await db.from("playlist_tracks").delete().eq("playlist_id", plRow.id);
  if (delErr) throw delErr;
  const entries = pl.tracks
    .map((t, position) => ({ playlist_id: plRow.id, track_id: trackUuid.get(t.externalId)!, position }))
    .filter((e) => e.track_id);
  for (const rows of chunk(entries, 500)) {
    const { error } = await db.from("playlist_tracks").insert(rows);
    if (error) throw error;
  }
  return plRow.id as string;
}
