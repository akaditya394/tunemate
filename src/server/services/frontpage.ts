import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

export interface FrontSong {
  title: string;
  artist: string;
  art: string;
}

interface Row {
  playlists: { user_id: string } | null;
  tracks: { id: string; name: string; album_art_url: string | null; track_artists: { position: number; artists: { name: string } | null }[] } | null;
}

/**
 * Songs for the public front page: only ones that at least two discoverable members have in visible playlists,
 * with no hint of who. If the database can't be reached (a build without keys), the page simply has no artwork.
 */
async function readFrontSongs(limit = 14): Promise<FrontSong[]> {
  try {
    const db = createAdminClient();
    const seen = new Map<string, { song: FrontSong; people: Set<string> }>();
    for (let page = 0; page < 5; page++) {
      const { data, error } = await db
        .from("playlist_tracks")
        .select("playlists!inner(user_id, hidden, profiles!inner(discoverable)), tracks!inner(id, name, album_art_url, track_artists(position, artists(name)))")
        .eq("playlists.hidden", false)
        .eq("playlists.profiles.discoverable", true)
        .not("tracks.album_art_url", "is", null)
        .order("playlist_id")
        .order("position")
        .range(page * 1000, page * 1000 + 999)
        .returns<Row[]>();
      if (error) throw error;
      for (const r of data ?? []) {
        const t = r.tracks;
        if (!t?.album_art_url || !r.playlists) continue;
        const artist = [...t.track_artists].sort((a, b) => a.position - b.position)[0]?.artists?.name ?? "";
        const e = seen.get(t.id) ?? { song: { title: t.name, artist, art: t.album_art_url }, people: new Set<string>() };
        e.people.add(r.playlists.user_id);
        seen.set(t.id, e);
      }
      if ((data?.length ?? 0) < 1000) break;
    }
    const pics = new Set<string>();
    const artists = new Set<string>();
    return [...seen.values()]
      .filter((e) => e.people.size >= 2)
      .sort((a, b) => b.people.size - a.people.size || a.song.title.localeCompare(b.song.title))
      .map((e) => e.song)
      .filter((s) => !pics.has(s.art) && !artists.has(s.artist) && pics.add(s.art) && artists.add(s.artist))
      .slice(0, limit);
  } catch {
    return [];
  }
}

/** The same list, read from the database at most once an hour. */
export const getFrontSongs = unstable_cache(() => readFrontSongs(), ["front-songs"], { revalidate: 3600 });
