/** Dusty Bins, server side. Never import from client components (uses the service-role client). */
import { createAdminClient } from "@/lib/supabase/admin";
import { artistKey, decadeOf, genreFamily, guessLanguage } from "@tunemate/core/music/normalize";
import { utcDay } from "@tunemate/core/community/shared";
import { BIN_CATEGORIES, capBins, classify, isBinCategory, pickFamily, seeded, type BinCandidate, type BinCategory } from "@tunemate/core/bins/classify";

type Admin = ReturnType<typeof createAdminClient>;

/** Bins are rebuilt lazily when older than this; hiding or deleting a playlist marks them stale. */
const MAX_AGE_MINUTES = 6 * 60;
const PAGE = 1000;
export const BIN_SIZE = 12;
/** A song shown to you without a reaction comes back no sooner than this. */
const RESHOW_DAYS = 3;

export interface BinTrack {
  track_key: string;
  track_id: string | null;
  title: string;
  artist: string;
  art_url: string | null;
  url: string | null;
  release_year: number | null;
  decade: string | null;
  genre: string | null;
  language: string | null;
  owner_count: number;
  category: BinCategory;
  reason: string;
  score: number;
}

export interface BinFilters {
  category: BinCategory | null;
  genre: string | null;
  decade: string | null;
  language: string | null;
  artist: string | null;
  rarity: 1 | 2 | null;
}

export interface BinFacets {
  categories: Map<BinCategory, number>;
  genres: [string, number][];
  decades: [string, number][];
  languages: [string, number][];
}

async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

function chunks<T>(xs: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

/**
 * Playlists that may feed the bins: visible, included in analysis, owned by members who are
 * discoverable, and not demo data. Shared by the rebuild and the owner reveal, so both apply
 * the same privacy rules.
 */
async function eligiblePlaylists(admin: Admin): Promise<{ id: string; user_id: string }[]> {
  const people = await fetchAll<{ id: string }>((a, b) => admin.from("profiles").select("id").eq("discoverable", true).order("id").range(a, b));
  const ids = new Set(people.map((p) => p.id));
  const lists = await fetchAll<{ id: string; user_id: string; platform: string }>((a, b) =>
    admin.from("playlists").select("id, user_id, platform").eq("hidden", false).eq("include_in_analysis", true).order("id").range(a, b),
  );
  return lists.filter((l) => ids.has(l.user_id) && l.platform !== "demo");
}

type TrackRow = {
  id: string;
  name: string;
  album_art_url: string | null;
  url: string | null;
  release_year: number | null;
  canonical_key: string | null;
  genres: string[] | null;
  duration_ms: number | null;
  track_artists: { position: number; artists: { name: string; name_key: string; genres: string[] | null } | null }[];
};

const keyOf = (t: { id: string; canonical_key: string | null }) => t.canonical_key || `id:${t.id}`;

/** Rebuilds bin_tracks from scratch. Returns the number of rare songs kept. */
export async function rebuildBins(admin: Admin = createAdminClient()): Promise<number> {
  const started = new Date();
  try {
    const playlists = await eligiblePlaylists(admin);
    const ownerOf = new Map(playlists.map((p) => [p.id, p.user_id]));
    const links: { playlist_id: string; track_id: string }[] = [];
    for (const ids of chunks([...ownerOf.keys()], 100)) {
      links.push(
        ...(await fetchAll<{ playlist_id: string; track_id: string }>((a, b) =>
          admin.from("playlist_tracks").select("playlist_id, track_id").in("playlist_id", ids).order("playlist_id").order("position").range(a, b),
        )),
      );
    }

    const tracks = new Map<string, TrackRow>();
    for (const ids of chunks([...new Set(links.map((l) => l.track_id))], 150)) {
      const { data, error } = await admin
        .from("tracks")
        .select("id, name, album_art_url, url, release_year, canonical_key, genres, duration_ms, track_artists(position, artists(name, name_key, genres))")
        .in("id", ids)
        .returns<TrackRow[]>();
      if (error) throw error;
      for (const t of data ?? []) tracks.set(t.id, t);
    }

    // One entry per song (all uploads of the same song collapse onto its canonical key).
    type Song = { t: TrackRow; artist: string; artistKey: string; families: (string | null)[]; family: string | null; tags: string[]; owners: Set<string> };
    const songs = new Map<string, Song>();
    const artistOwners = new Map<string, Set<string>>();
    const artistSongs = new Map<string, Set<string>>();
    const users = new Set<string>();
    for (const l of links) {
      const t = tracks.get(l.track_id);
      const uid = ownerOf.get(l.playlist_id);
      if (!t || !uid) continue;
      users.add(uid);
      const key = keyOf(t);
      let s = songs.get(key);
      if (!s) {
        const main = [...t.track_artists].sort((a, b) => a.position - b.position)[0]?.artists;
        const artist = main?.name ?? "Unknown artist";
        const tags = [...(t.genres ?? []), ...(main?.genres ?? [])];
        s = { t, artist, artistKey: main?.name_key || artistKey(artist), families: tags.map(genreFamily), family: null, tags, owners: new Set() };
        songs.set(key, s);
      } else if ((!s.t.release_year && t.release_year) || (!s.t.album_art_url && t.album_art_url)) {
        s.t = { ...t, release_year: t.release_year ?? s.t.release_year, album_art_url: t.album_art_url ?? s.t.album_art_url };
      }
      s.owners.add(uid);
      if (!artistOwners.has(s.artistKey)) artistOwners.set(s.artistKey, new Set());
      artistOwners.get(s.artistKey)!.add(uid);
      if (!artistSongs.has(s.artistKey)) artistSongs.set(s.artistKey, new Set());
      artistSongs.get(s.artistKey)!.add(key);
    }

    // How often each family is tagged at all, to settle ties when picking a song's family.
    const tagged = new Map<string, number>();
    for (const s of songs.values()) for (const f of new Set(s.families)) if (f) tagged.set(f, (tagged.get(f) ?? 0) + 1);
    for (const s of songs.values()) s.family = pickFamily(s.families, tagged);

    const familyCount = new Map<string, number>();
    let withFamily = 0;
    for (const s of songs.values()) {
      if (!s.family) continue;
      withFamily++;
      familyCount.set(s.family, (familyCount.get(s.family) ?? 0) + 1);
    }
    const pool = {
      users: users.size,
      familyShare: new Map([...familyCount].map(([f, n]) => [f, n / Math.max(withFamily, 1)])),
      nowYear: started.getUTCFullYear(),
    };

    const rows = [];
    for (const [key, s] of songs) {
      const c: BinCandidate = {
        key,
        title: s.t.name,
        artist: s.artist,
        artistKey: s.artistKey,
        year: s.t.release_year,
        family: s.family,
        durationMs: s.t.duration_ms,
        owners: s.owners.size,
        artistOwners: artistOwners.get(s.artistKey)?.size ?? 1,
        artistSongs: artistSongs.get(s.artistKey)?.size ?? 1,
      };
      const r = classify(c, pool);
      if (!r) continue;
      rows.push({
        track_key: key,
        track_id: s.t.id,
        title: s.t.name.slice(0, 300),
        artist: s.artist.slice(0, 300),
        artist_key: s.artistKey,
        art_url: s.t.album_art_url,
        url: s.t.url,
        release_year: s.t.release_year,
        decade: decadeOf(s.t.release_year),
        genre: s.family,
        language: guessLanguage(s.t.name, s.tags),
        owner_count: c.owners,
        artist_owner_count: c.artistOwners,
        category: r.category,
        reason: r.reason,
        score: r.score,
        computed_at: started.toISOString(),
      });
    }

    const kept = capBins(rows, songs.size);
    for (const batch of chunks(kept, 500)) {
      const { error } = await admin.from("bin_tracks").upsert(batch, { onConflict: "track_key" });
      if (error) throw error;
    }
    // Anything not refreshed this run is no longer rare (or no longer visible): drop it.
    const { error: delErr } = await admin.from("bin_tracks").delete().lt("computed_at", started.toISOString());
    if (delErr) throw delErr;
    await admin
      .from("bin_runs")
      .update({ computed_at: started.toISOString(), lease_until: null, pool_users: users.size, pool_tracks: songs.size })
      .eq("id", 1);
    return kept.length;
  } catch (e) {
    await admin.from("bin_runs").update({ lease_until: null }).eq("id", 1);
    throw e;
  }
}

/** Rebuilds if stale. Only one request at a time gets the lease; the rest read what's there. */
export async function ensureBinsFresh(): Promise<void> {
  const admin = createAdminClient();
  const { data: claimed } = await admin.rpc("bin_claim_rebuild", { max_age_minutes: MAX_AGE_MINUTES });
  if (claimed) await rebuildBins(admin);
}

export async function binStatus(): Promise<{ computed_at: string | null; pool_users: number }> {
  const { data } = await createAdminClient().from("bin_runs").select("computed_at, pool_users").eq("id", 1).maybeSingle();
  return { computed_at: data?.computed_at ?? null, pool_users: data?.pool_users ?? 0 };
}

/** Canonical keys of every song in the viewer's own playlists (hidden ones too): never dig up your own records. */
async function ownKeys(admin: Admin, userId: string): Promise<Set<string>> {
  const lists = await fetchAll<{ id: string }>((a, b) => admin.from("playlists").select("id").eq("user_id", userId).order("id").range(a, b));
  const keys = new Set<string>();
  for (const ids of chunks(lists.map((l) => l.id), 100)) {
    const rows = await fetchAll<{ tracks: { id: string; canonical_key: string | null } | null }>((a, b) =>
      admin
        .from("playlist_tracks")
        .select("tracks(id, canonical_key)")
        .in("playlist_id", ids)
        .order("playlist_id")
        .order("position")
        .range(a, b)
        .returns<{ tracks: { id: string; canonical_key: string | null } | null }[]>(),
    );
    for (const r of rows) if (r.tracks) keys.add(keyOf(r.tracks));
  }
  return keys;
}

const BIN_COLUMNS = "track_key, track_id, title, artist, art_url, url, release_year, decade, genre, language, owner_count, category, reason, score";

export function parseFilters(sp: Record<string, string | string[] | undefined>): BinFilters {
  const one = (k: string) => {
    const v = sp[k];
    const s = (Array.isArray(v) ? v[0] : v)?.trim();
    return s ? s.slice(0, 60) : null;
  };
  const cat = one("bin");
  const rarity = one("rarity");
  return {
    category: isBinCategory(cat) ? cat : null,
    genre: one("genre"),
    decade: one("decade") && /^\d{4}s$/.test(one("decade")!) ? one("decade") : null,
    language: one("lang"),
    artist: one("artist"),
    rarity: rarity === "1" ? 1 : rarity === "2" ? 2 : null,
  };
}

/**
 * The viewer's dig through the bins: rare songs that aren't theirs, matching the filters,
 * leaving out what they skipped or already kept, and preferring songs they haven't been shown
 * lately. Order is stable within a day and different for each member.
 */
export async function loadBin(userId: string, f: BinFilters): Promise<{ tracks: BinTrack[]; facets: BinFacets; total: number }> {
  const admin = createAdminClient();
  const [all, mine, history] = await Promise.all([
    fetchAll<BinTrack>((a, b) => admin.from("bin_tracks").select(BIN_COLUMNS).order("track_key").range(a, b)),
    ownKeys(admin, userId),
    fetchAll<{ track_key: string; shown_at: string; saved: boolean; interesting: boolean; skipped: boolean }>((a, b) =>
      admin.from("bin_history").select("track_key, shown_at, saved, interesting, skipped").eq("user_id", userId).order("track_key").range(a, b),
    ),
  ]);
  const seen = new Map(history.map((h) => [h.track_key, h]));
  const available = all.filter((t) => {
    if (mine.has(t.track_key)) return false;
    const h = seen.get(t.track_key);
    return !(h && (h.skipped || h.saved || h.interesting));
  });

  // Facets count what's diggable for this member before the other filters narrow it.
  const count = (pick: (t: BinTrack) => string | null) => {
    const m = new Map<string, number>();
    for (const t of available) {
      const v = pick(t);
      if (v) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  const facets: BinFacets = {
    categories: new Map(BIN_CATEGORIES.map((c) => [c.id, available.filter((t) => t.category === c.id).length])),
    genres: count((t) => t.genre),
    decades: count((t) => t.decade).sort((a, b) => a[0].localeCompare(b[0])),
    languages: count((t) => t.language),
  };

  const artistQ = f.artist?.toLowerCase();
  const matching = available.filter(
    (t) =>
      (!f.category || t.category === f.category) &&
      (!f.genre || t.genre === f.genre) &&
      (!f.decade || t.decade === f.decade) &&
      (!f.language || t.language === f.language) &&
      (!f.rarity || t.owner_count === f.rarity) &&
      (!artistQ || t.artist.toLowerCase().includes(artistQ)),
  );

  const day = utcDay();
  const recent = Date.now() - RESHOW_DAYS * 86_400_000;
  const rank = (t: BinTrack) => t.score * (0.55 + 0.9 * seeded(`${userId}:${day}:${t.track_key}`));
  const fresh = matching.filter((t) => !seen.has(t.track_key) || Date.parse(seen.get(t.track_key)!.shown_at) < recent);
  const stale = matching.filter((t) => !fresh.includes(t));
  // Mix categories when browsing everything, so one big bin doesn't crowd out the others.
  const pickFrom = (xs: BinTrack[]) => {
    const sorted = [...xs].sort((a, b) => rank(b) - rank(a));
    if (f.category) return sorted;
    const byCat = new Map<string, BinTrack[]>();
    for (const t of sorted) byCat.set(t.category, [...(byCat.get(t.category) ?? []), t]);
    const out: BinTrack[] = [];
    while (out.length < sorted.length) for (const list of byCat.values()) if (list.length) out.push(list.shift()!);
    return out;
  };
  const tracks = [...pickFrom(fresh), ...pickFrom(stale)].slice(0, BIN_SIZE);

  if (tracks.length) {
    const now = new Date().toISOString();
    await admin.from("bin_history").upsert(
      tracks
        .filter((t) => !seen.has(t.track_key) || Date.parse(seen.get(t.track_key)!.shown_at) < recent)
        .map((t) => ({ user_id: userId, track_key: t.track_key, title: t.title, artist: t.artist, art_url: t.art_url, url: t.url, shown_at: now })),
      { onConflict: "user_id,track_key" },
    );
  }
  return { tracks, facets, total: matching.length };
}

/**
 * Who has this song, for someone who asked to connect over it. Only members in the eligible
 * pool (visible playlist, discoverable) who the viewer could already open a profile for, and
 * who haven't blocked them (or been blocked). The viewer is never told about anyone else.
 */
export async function binOwners(viewerId: string, trackKey: string): Promise<string[]> {
  const admin = createAdminClient();
  const { data: hit } = await admin.from("bin_tracks").select("track_key").eq("track_key", trackKey).maybeSingle();
  if (!hit) return [];
  const playlists = await eligiblePlaylists(admin);
  const ownerOf = new Map(playlists.map((p) => [p.id, p.user_id]));
  const { data: tracks } = trackKey.startsWith("id:")
    ? await admin.from("tracks").select("id").eq("id", trackKey.slice(3))
    : await admin.from("tracks").select("id").eq("canonical_key", trackKey).limit(200);
  const ids = (tracks ?? []).map((t) => t.id);
  if (!ids.length) return [];
  const owners = new Set<string>();
  for (const part of chunks(ids, 100)) {
    const { data } = await admin.from("playlist_tracks").select("playlist_id").in("track_id", part).limit(1000);
    for (const r of data ?? []) {
      const uid = ownerOf.get(r.playlist_id);
      if (uid && uid !== viewerId) owners.add(uid);
    }
  }
  if (!owners.size) return [];
  const { data: blocks } = await admin
    .from("blocks")
    .select("blocker_id, blocked_id")
    .or(`blocker_id.eq.${viewerId},blocked_id.eq.${viewerId}`);
  for (const b of blocks ?? []) {
    owners.delete(b.blocker_id);
    owners.delete(b.blocked_id);
  }
  return [...owners];
}
