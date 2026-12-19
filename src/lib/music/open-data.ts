/**
 * Song details from open, public-domain (CC0) data, for lists members type themselves:
 *  - MusicBrainz core data: the song, its artists and first release year.
 *  - Wikidata: each artist's genres, looked up by MusicBrainz id so namesakes don't mix.
 * MusicBrainz's own genre tags are under a different licence and are not used.
 *
 * Best effort: anything not found (or not found in time) is saved just as it was typed.
 */
import { sleep } from "@tunemate/core/music/http";
import { artistKey, nameKey, trackTitleKey } from "@tunemate/core/music/normalize";
import type { TypedSong } from "@tunemate/core/music/song-list";

const MUSICBRAINZ = "https://musicbrainz.org/ws/2/recording";
const WIKIDATA = "https://query.wikidata.org/sparql";
/** MusicBrainz allows one request a second. */
const GAP_MS = 1100;
const BATCH = 5;

export interface SongDetails {
  recordingId: string;
  title: string;
  year: number | null;
  /** The artist they typed first, then anyone else credited. */
  artists: { id: string; name: string; genres: string[] }[];
}

export interface Recording {
  id: string;
  title: string;
  "first-release-date"?: string;
  "artist-credit"?: { name: string; artist: { id: string; name: string } }[];
}

const headers = () => ({ "User-Agent": process.env.MUSIC_DATA_USER_AGENT || "music-metadata-client/1.0", Accept: "application/json" });
const quoted = (s: string) => `"${s.replace(/[\\"]/g, "\\$&")}"`;

/** The best recording for a typed song: same title and artist, earliest release year of any version. */
export function pickRecording(song: TypedSong, recordings: Recording[]): SongDetails | null {
  const title = trackTitleKey(song.title);
  const artist = artistKey(song.artist);
  const isArtist = (c: { name: string; artist: { name: string } }) => artistKey(c.name) === artist || artistKey(c.artist.name) === artist;
  const hits = recordings
    .filter((r) => trackTitleKey(r.title) === title && r["artist-credit"]?.some(isArtist))
    // The song as typed before its edits and live versions.
    .sort((a, b) => Number(nameKey(b.title) === nameKey(song.title)) - Number(nameKey(a.title) === nameKey(song.title)));
  if (!hits.length) return null;
  const years = hits.map((r) => Number(r["first-release-date"]?.slice(0, 4))).filter((y) => y >= 1900);
  const credits = [...hits[0]["artist-credit"]!].sort((a, b) => Number(isArtist(b)) - Number(isArtist(a)));
  return {
    recordingId: hits[0].id,
    title: hits[0].title,
    year: years.length ? Math.min(...years) : null,
    artists: credits.slice(0, 5).map((c) => ({ id: c.artist.id, name: c.artist.name, genres: [] })),
  };
}

/** "Indian film music" -> "indian film", "hip-hop" -> "hip hop": the wording the rest of TuneMate uses. */
export function cleanGenre(label: string): string {
  return label.toLowerCase().replace(/\s+music$/, "").replace(/hip-hop/g, "hip hop").trim();
}

async function search(songs: TypedSong[], deadline: number): Promise<Recording[]> {
  const query = songs.map((s) => `(recording:${quoted(s.title)} AND artist:${quoted(s.artist)})`).join(" OR ");
  for (let wait = GAP_MS; ; wait *= 2) {
    const res = await fetch(`${MUSICBRAINZ}?fmt=json&limit=100&query=${encodeURIComponent(query)}`, {
      headers: headers(),
      cache: "no-store",
      signal: AbortSignal.timeout(Math.max(1000, deadline - Date.now())),
    });
    if (res.ok) return ((await res.json()) as { recordings?: Recording[] }).recordings ?? [];
    // 503 = busy or too fast: back off while there's time left.
    if (res.status !== 503 || Date.now() + wait > deadline) throw new Error(`MusicBrainz ${res.status}`);
    await sleep(wait);
  }
}

async function genresFor(artistIds: string[]): Promise<Map<string, string[]>> {
  const ids = artistIds.filter((id) => /^[0-9a-f-]{36}$/.test(id));
  if (!ids.length) return new Map();
  const sparql = `SELECT ?mb (GROUP_CONCAT(DISTINCT ?l; separator="|") AS ?g) WHERE {
    VALUES ?mb { ${ids.map((id) => `"${id}"`).join(" ")} }
    ?a wdt:P434 ?mb; wdt:P136 ?x. ?x rdfs:label ?l. FILTER(LANG(?l) = "en")
  } GROUP BY ?mb`;
  const res = await fetch(`${WIKIDATA}?format=json`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/x-www-form-urlencoded" },
    body: `query=${encodeURIComponent(sparql)}`,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Wikidata ${res.status}`);
  const body = (await res.json()) as { results: { bindings: { mb: { value: string }; g: { value: string } }[] } };
  return new Map(body.results.bindings.map((b) => [b.mb.value, [...new Set(b.g.value.split("|").map(cleanGenre).filter(Boolean))].slice(0, 8)]));
}

/** Details per song, in the same order; null where nothing matched. Stops looking after `budgetMs`. */
export async function lookUpSongs(songs: TypedSong[], budgetMs = 25_000): Promise<(SongDetails | null)[]> {
  const out: (SongDetails | null)[] = songs.map(() => null);
  const deadline = Date.now() + budgetMs;
  const run = async (indexes: number[], size: number) => {
    for (let i = 0; i < indexes.length; i += size) {
      if (Date.now() + GAP_MS > deadline) return;
      const part = indexes.slice(i, i + size);
      const found = await search(part.map((n) => songs[n]), deadline);
      for (const n of part) out[n] = pickRecording(songs[n], found);
      await sleep(GAP_MS);
    }
  };
  try {
    await run(songs.map((_, i) => i), BATCH);
    // A much-recorded song can crowd the others out of a shared search, so try the misses alone.
    await run(out.flatMap((d, i) => (d ? [] : [i])), 1);
  } catch (e) {
    console.error("song lookup stopped early", e);
  }
  try {
    const found = out.filter((d): d is SongDetails => !!d);
    const genres = await genresFor([...new Set(found.flatMap((d) => d.artists.map((a) => a.id)))]);
    for (const d of found) for (const a of d.artists) a.genres = genres.get(a.id) ?? [];
  } catch (e) {
    console.error("genre lookup failed", e);
  }
  return out;
}
