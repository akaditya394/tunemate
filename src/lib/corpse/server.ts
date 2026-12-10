/** Exquisite Corpse, server side. Never import from client components (uses the service-role client). */
import { createAdminClient } from "@/lib/supabase/admin";
import { artistKey, genreFamily } from "@tunemate/core/music/normalize";
import type { SongSnap } from "@tunemate/core/community/shared";
import type { ConnectionType, CorpseMode, SongFacts } from "@tunemate/core/corpse/shared";

type Admin = ReturnType<typeof createAdminClient>;

export interface CorpseGame {
  id: string;
  creator_id: string;
  theme: string | null;
  mode: CorpseMode;
  status: "active" | "complete" | "cancelled" | "stalled";
  turn_hours: number;
  turns_taken: number;
  current_user_id: string | null;
  turn_deadline: string | null;
  missed_in_row: number;
  last_missed_by: string | null;
  created_at: string;
  completed_at: string | null;
  ended_at: string | null;
}
export const GAME_COLUMNS =
  "id, creator_id, theme, mode, status, turn_hours, turns_taken, current_user_id, turn_deadline, missed_in_row, last_missed_by, created_at, completed_at, ended_at";

export interface CorpseTurn extends SongSnap {
  position: number;
  user_id: string | null;
  release_year: number | null;
  genres: string[];
  artist_key: string | null;
  connection: ConnectionType | null;
  explanation: string | null;
  created_at: string;
}
export const TURN_COLUMNS = "position, user_id, track_id, title, artist, art_url, url, release_year, genres, artist_key, connection, explanation, created_at";

/** Facts about a song for checking connections: year, every credited artist, genre families. */
export async function songFacts(admin: Admin, trackId: string): Promise<SongFacts | null> {
  const { data } = await admin
    .from("tracks")
    .select("name, release_year, genres, track_artists(position, artists(name, name_key, genres))")
    .eq("id", trackId)
    .maybeSingle<{
      name: string;
      release_year: number | null;
      genres: string[] | null;
      track_artists: { position: number; artists: { name: string; name_key: string; genres: string[] | null } | null }[];
    }>();
  if (!data) return null;
  const artists = [...data.track_artists].sort((a, b) => a.position - b.position).flatMap((ta) => (ta.artists ? [ta.artists] : []));
  const main = artists[0];
  const families = new Set<string>();
  for (const g of [...(data.genres ?? []), ...(main?.genres ?? [])]) {
    const f = genreFamily(g);
    if (f) families.add(f);
  }
  return {
    title: data.name,
    artist: main?.name ?? "Unknown artist",
    year: data.release_year,
    artistKeys: [...new Set(artists.map((a) => a.name_key || artistKey(a.name)).filter(Boolean))],
    families: [...families],
  };
}

/** Facts stored with a turn, so later checks still work if the track is deleted. */
export function turnFacts(t: Pick<CorpseTurn, "title" | "artist" | "release_year" | "genres" | "artist_key">): SongFacts {
  return {
    title: t.title,
    artist: t.artist,
    year: t.release_year,
    artistKeys: (t.artist_key ?? "").split("|").filter(Boolean),
    families: t.genres ?? [],
  };
}

/** Hands on any turns that ran out of time, for these games. */
export async function settleGames(games: Pick<CorpseGame, "id" | "status" | "turn_deadline">[]): Promise<boolean> {
  const due = games.filter((g) => g.status === "active" && g.turn_deadline && Date.parse(g.turn_deadline) <= Date.now());
  if (!due.length) return false;
  const admin = createAdminClient();
  await Promise.all(due.map((g) => admin.rpc("corpse_settle", { gid: g.id })));
  return true;
}

/** The song the current player has to follow. Only ever given to the player whose turn it is. */
export async function previousTurnFor(viewerId: string, game: CorpseGame): Promise<CorpseTurn | null> {
  if (game.status !== "active" || game.current_user_id !== viewerId || game.turns_taken === 0) return null;
  const { data } = await createAdminClient()
    .from("corpse_turns")
    .select(TURN_COLUMNS)
    .eq("game_id", game.id)
    .eq("position", game.turns_taken - 1)
    .maybeSingle<CorpseTurn>();
  return data ?? null;
}

/** True if the viewer has blocked, or been blocked by, anyone already in the game. */
export async function blockedWithPlayers(admin: Admin, gameId: string, userId: string): Promise<boolean> {
  const [{ data: players }, { data: blocks }] = await Promise.all([
    admin.from("corpse_players").select("user_id").eq("game_id", gameId),
    admin.from("blocks").select("blocker_id, blocked_id").or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`),
  ]);
  const others = new Set((blocks ?? []).map((b) => (b.blocker_id === userId ? b.blocked_id : b.blocker_id)));
  return (players ?? []).some((p) => others.has(p.user_id));
}

/** Was this song already played in the game? (Compared by track and by title + artist, so re-uploads count.) */
export async function alreadyPlayed(gameId: string, trackId: string, title: string, artist: string): Promise<boolean> {
  const { data } = await createAdminClient().from("corpse_turns").select("track_id, title, artist").eq("game_id", gameId);
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  return (data ?? []).some((t) => t.track_id === trackId || (norm(t.title) === norm(title) && norm(t.artist) === norm(artist)));
}
