/** Reads a typed or pasted list of songs, one per line: "Song - Artist" or "Song by Artist". */
import { canonicalTrackKey } from "./normalize";

export const MAX_SONGS_PER_LIST = 50;
const MAX_TITLE = 150;
const MAX_ARTIST = 100;

export interface TypedSong {
  title: string;
  artist: string;
}

export function parseSongList(raw: string): { songs: TypedSong[]; unread: string[] } {
  const songs = new Map<string, TypedSong>();
  const unread: string[] = [];
  for (const full of raw.split(/\r?\n/)) {
    const line = full.replace(/^\s*(?:[•*]|\d{1,3}[.)])\s+/, "").replace(/[ \u00a0]+/g, " ").trim();
    if (!line) continue;
    // The last separator wins, so "Song - Live - Artist" keeps its full title.
    const m = /^(.+)(?:\s[-–—]\s|\t|\s\|\s)(.+)$/.exec(line) ?? /^(.+)\sby\s(.+)$/i.exec(line);
    const title = m?.[1].trim().replace(/^["“](.+)["”]$/, "$1").slice(0, MAX_TITLE);
    const artist = m?.[2].trim().slice(0, MAX_ARTIST);
    if (!title || !artist) {
      unread.push(line.slice(0, 120));
      continue;
    }
    const key = canonicalTrackKey(title, artist);
    if (!songs.has(key)) songs.set(key, { title, artist });
  }
  return { songs: [...songs.values()], unread };
}

/** Why this list can't be saved, or null when it's fine. Shared by the server and the app. */
export function checkSongList(raw: string): string | null {
  const { songs, unread } = parseSongList(raw);
  if (!raw.trim()) return "Add at least one song.";
  if (unread.length) return `Write each line as Song - Artist. Check this one: “${unread[0]}”`;
  if (songs.length > MAX_SONGS_PER_LIST) return `Add up to ${MAX_SONGS_PER_LIST} songs in one list.`;
  return null;
}

/** What to tell someone after saving a list. */
export function describeSongList({ added, recognised }: { added: number; recognised: number }): string {
  const saved = `In the crate! ${added} ${added === 1 ? "song" : "songs"} saved.`;
  return recognised < added
    ? `${saved} We recognised ${recognised}; check the spelling of the rest, or refresh the list later.`
    : saved;
}
