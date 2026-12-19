/**
 * Rebuilds taste profiles (Musical DNA) and match rows. Runs on the server with the
 * service role because matching needs every discoverable user's (public) profile.
 *
 * Which playlists count:
 *   profile        (owner's own DNA)  = playlists with include_in_analysis
 *   public_profile (matching, others) = playlists with include_in_analysis AND not hidden
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { countsForTaste } from "@/lib/music/sources";
import { buildTasteProfile, nicheScore, pickPersonality, type TasteProfile, type TasteTrackInput } from "@tunemate/core/taste/profile";
import { buildCorpusStats, scoreMatch, type CorpusStats } from "@tunemate/core/taste/scoring";

const PLAYLIST_TRACKS_SELECT =
  "id, platform, hidden, include_in_analysis, playlist_tracks(position, tracks(name, album_art_url, release_year, isrc, genres, track_artists(position, artists(name, genres, image_url))))";

/** A row of PLAYLIST_TRACKS_SELECT. */
interface PlaylistRow {
  id: string;
  platform: string;
  hidden: boolean;
  include_in_analysis: boolean | null;
  playlist_tracks:
    | {
        position: number;
        tracks: {
          name: string;
          album_art_url: string | null;
          release_year: number | null;
          isrc: string | null;
          genres: string[] | null;
          track_artists: { position: number; artists: { name: string; genres: string[] | null; image_url: string | null } | null }[] | null;
        } | null;
      }[]
    | null;
}

function toInputs(playlists: PlaylistRow[]): TasteTrackInput[] {
  const out: TasteTrackInput[] = [];
  for (const p of playlists) {
    for (const pt of p.playlist_tracks ?? []) {
      const t = pt.tracks;
      if (!t) continue;
      const artists = [...(t.track_artists ?? [])]
        .sort((x, y) => x.position - y.position)
        .map((ta) => ta.artists)
        .filter((a): a is NonNullable<typeof a> => !!a)
        .map((a) => ({ name: a.name, genres: a.genres ?? [], imageUrl: a.image_url ?? null }));
      out.push({
        name: t.name,
        albumArtUrl: t.album_art_url,
        releaseYear: t.release_year,
        isrc: t.isrc,
        genres: t.genres ?? [],
        playlistId: p.id,
        artists,
      });
    }
  }
  return out;
}

/** Rebuild one user's taste profile (analysed playlists for them; visible + analysed ones for matching). */
export async function rebuildTasteProfile(userId: string, db: SupabaseClient = createAdminClient()) {
  const { data: playlists, error } = await db.from("playlists").select(PLAYLIST_TRACKS_SELECT).eq("user_id", userId).returns<PlaylistRow[]>();
  if (error) throw error;
  const analysed = (playlists ?? []).filter((p) => p.include_in_analysis !== false && countsForTaste(p.platform));
  const visible = analysed.filter((p) => !p.hidden);
  const profile = buildTasteProfile(toInputs(analysed), analysed.length);
  const publicProfile = buildTasteProfile(toInputs(visible), visible.length);
  const { error: upErr } = await db.from("taste_profiles").upsert({
    user_id: userId,
    profile,
    public_profile: publicProfile,
    updated_at: new Date().toISOString(),
  });
  if (upErr) throw upErr;
  return { profile, publicProfile };
}

async function loadDiscoverableProfiles(db: SupabaseClient) {
  const { data, error } = await db
    .from("taste_profiles")
    .select("user_id, public_profile, profiles!inner(discoverable)")
    .eq("profiles.discoverable", true)
    .returns<{ user_id: string; public_profile: TasteProfile | null }[]>();
  if (error) throw error;
  return (data ?? [])
    .map((r) => ({ userId: r.user_id, profile: r.public_profile }))
    .filter((r): r is { userId: string; profile: TasteProfile } => !!r.profile && r.profile.trackCount > 0);
}

async function loadBlockedPairs(db: SupabaseClient, userId?: string) {
  let q = db.from("blocks").select("blocker_id, blocked_id");
  if (userId) q = q.or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
  const { data, error } = await q;
  if (error) throw error;
  return new Set((data ?? []).flatMap((b) => [`${b.blocker_id}:${b.blocked_id}`, `${b.blocked_id}:${b.blocker_id}`]));
}

/**
 * The niche score needs the whole community (how many listeners share each artist),
 * so it is filled in here rather than in buildTasteProfile. Personality is re-picked
 * because "The Underground Explorer" depends on it.
 */
function withNiche(p: TasteProfile, stats: CorpusStats): TasteProfile {
  if (!p || p.version !== 2) return p;
  const niche = nicheScore(Object.keys(p.artists), stats.artistDf, stats.users);
  if (niche === p.dna.niche) return p;
  const next: TasteProfile = { ...p, dna: { ...p.dna, niche } };
  next.personality = pickPersonality(next, Object.values(p.tracks).map((t) => t.name));
  return next;
}

async function updateNiche(db: SupabaseClient, userId: string, stats: CorpusStats) {
  const { data } = await db.from("taste_profiles").select("profile, public_profile").eq("user_id", userId).maybeSingle();
  if (!data) return;
  const profile = withNiche(data.profile, stats);
  const publicProfile = withNiche(data.public_profile, stats);
  if (profile === data.profile && publicProfile === data.public_profile) return;
  await db.from("taste_profiles").update({ profile, public_profile: publicProfile }).eq("user_id", userId);
}

function matchRows(aId: string, a: TasteProfile, bId: string, b: TasteProfile, stats: CorpusStats) {
  const details = scoreMatch(a, b, stats);
  const computed_at = new Date().toISOString();
  return [
    { user_id: aId, other_id: bId, score: details.score, details, computed_at },
    { user_id: bId, other_id: aId, score: details.score, details, computed_at },
  ];
}

async function insertRows(db: SupabaseClient, rows: ReturnType<typeof matchRows>) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from("matches").upsert(rows.slice(i, i + 500), { onConflict: "user_id,other_id" });
    if (error) throw error;
  }
}

/**
 * Every score depends a little on the whole community (how rare an artist is, how alike the typical
 * pair is). Up to this many listeners, one person's change refreshes everyone's scores, so a list never
 * ranks fresh scores against stale ones. Beyond it one library barely moves those numbers.
 */
const REFRESH_ALL_MAX_USERS = 30;

/** Scores for every pair that isn't blocked, optionally only those involving one user. */
function pairRows(everyone: { userId: string; profile: TasteProfile }[], blocked: Set<string>, stats: CorpusStats, onlyUser?: string) {
  const rows: ReturnType<typeof matchRows> = [];
  for (let i = 0; i < everyone.length; i++) {
    for (let j = i + 1; j < everyone.length; j++) {
      const a = everyone[i];
      const b = everyone[j];
      if (onlyUser && a.userId !== onlyUser && b.userId !== onlyUser) continue;
      if (blocked.has(`${a.userId}:${b.userId}`)) continue;
      rows.push(...matchRows(a.userId, a.profile, b.userId, b.profile, stats));
    }
  }
  return rows;
}

/** Called whenever a user adds/removes/hides a playlist or changes discoverability. */
export async function recomputeForUser(userId: string) {
  const db = createAdminClient();
  // Playlists or visibility changed: Dusty Bins rebuild on their next visit.
  await db.from("bin_runs").update({ computed_at: null }).eq("id", 1);
  await rebuildTasteProfile(userId, db);

  const { error: delErr } = await db.from("matches").delete().or(`user_id.eq.${userId},other_id.eq.${userId}`);
  if (delErr) throw delErr;

  const everyone = await loadDiscoverableProfiles(db);
  const stats = buildCorpusStats(everyone.map((p) => p.profile));
  await updateNiche(db, userId, stats);
  const refreshAll = everyone.length <= REFRESH_ALL_MAX_USERS;
  // Not discoverable or no visible tracks: no matches either way (the others may still need a refresh).
  if (!refreshAll && !everyone.some((p) => p.userId === userId)) return;

  const blocked = await loadBlockedPairs(db, refreshAll ? undefined : userId);
  await insertRows(db, pairRows(everyone, blocked, stats, refreshAll ? undefined : userId));
}

/** Full rebuild for every user (after deploys, or a nightly job so IDF stays fresh as people join). */
export async function recomputeAll() {
  const db = createAdminClient();
  const { data: users, error } = await db.from("profiles").select("id");
  if (error) throw error;
  for (const u of users ?? []) await rebuildTasteProfile(u.id, db);

  const everyone = await loadDiscoverableProfiles(db);
  const stats = buildCorpusStats(everyone.map((p) => p.profile));
  for (const u of users ?? []) await updateNiche(db, u.id, stats);
  const blocked = await loadBlockedPairs(db);
  const rows = pairRows(everyone, blocked, stats);
  const { error: delErr } = await db.from("matches").delete().not("user_id", "is", null);
  if (delErr) throw delErr;
  await insertRows(db, rows);
  return { users: everyone.length, pairs: rows.length / 2 };
}
