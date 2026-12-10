/**
 * Musical compatibility between two taste profiles. All tuning knobs live here.
 * Platform-independent: it only sees canonical artist/track keys, genre families,
 * eras, languages and DNA scores, never platform ids.
 *
 *   raw   = Σ weight_i · similarity_i / Σ weight_i      (over the signals both users have)
 *   score = round(100 · raw ^ CALIBRATION_EXPONENT)
 *
 * Signals (each in 0..1):
 *   artists   – weighted Jaccard over artist shares, each artist weighted by IDF
 *   tracks    – IDF-weighted overlap coefficient over canonical tracks
 *   genres    – weighted Jaccard over genre-family shares, weighted by IDF
 *   decades   – histogram intersection of release-decade shares
 *   languages – histogram intersection of best-guess language shares
 *   style     – closeness of diversity, exploration and nostalgia scores
 *
 * IDF ("inverse document frequency") is computed over all discoverable users:
 *   idf(x) = ln((N + 1) / (df(x) + 1)) + 1
 * A shared artist only two people have counts several times more than a shared global
 * hit. This does NOT reward obscurity by itself: rare artists you don't share also
 * weigh more in the denominator, so two niche listeners with nothing in common still score low.
 */
import type { TasteProfile } from "./profile";

export const WEIGHTS = {
  artists: 0.32,
  tracks: 0.15,
  genres: 0.2,
  decades: 0.1,
  languages: 0.1,
  style: 0.13,
} as const;

/** < 1 lifts mid-range scores so they read naturally (raw 0.25 → ~47%, 0.5 → ~68%). */
export const CALIBRATION_EXPONENT = 0.55;
/** How many shared items to show on a match card. */
export const TOP_SHARED = 5;
/** A shared decade must be at least this share of both users' tracks to be mentioned. */
export const DECADE_MENTION_MIN_SHARE = 0.15;
/** Artists/genres held by at least this share of users are "mainstream" and left out of explanations. */
export const MAINSTREAM_SHARE = 0.5;
/** Below this many users the mainstream test is meaningless (everything shared looks common). */
export const MAINSTREAM_MIN_USERS = 5;
/** Language signal only counts when we could guess a language for this share of both users' tracks. */
export const LANGUAGE_MIN_COVERAGE = 0.2;

export type Signal = keyof typeof WEIGHTS;

export interface CorpusStats {
  users: number;
  artistDf: Map<string, number>;
  trackDf: Map<string, number>;
  genreDf: Map<string, number>;
}

export interface MatchDetails {
  score: number;
  raw: number;
  components: Partial<Record<Signal, number | null>>;
  sharedArtists: { name: string; imageUrl: string | null }[];
  sharedArtistCount: number;
  sharedTracks: { name: string; artist: string; art: string | null }[];
  sharedTrackCount: number;
  /** Shared genres, finest available (platform genre if both have it, else family). */
  sharedGenres: string[];
  sharedDecade?: string | null;
  sharedLanguages?: string[];
  /** Bullet-point breakdown: "Share 12 artists", "Both enjoy 2000s indie & alternative". */
  reasons?: string[];
  /** The single most interesting thing in common (the rarest shared artist or track). */
  highlight?: string | null;
  explanation: string;
}

export function buildCorpusStats(profiles: TasteProfile[]): CorpusStats {
  const artistDf = new Map<string, number>();
  const trackDf = new Map<string, number>();
  const genreDf = new Map<string, number>();
  const bump = (m: Map<string, number>, keys: string[]) => keys.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
  for (const p of profiles) {
    bump(artistDf, Object.keys(p.artists));
    bump(trackDf, Object.keys(p.tracks));
    bump(genreDf, Object.keys(familiesOf(p)));
  }
  return { users: profiles.length, artistDf, trackDf, genreDf };
}

/** v1 profiles (before families existed) fall back to raw genres. */
function familiesOf(p: TasteProfile): Record<string, number> {
  return p.families && Object.keys(p.families).length ? p.families : (p.genres ?? {});
}

export function idf(df: number, users: number): number {
  // Both users being compared have the item, so df >= 2 in practice; clamp for safety.
  const n = Math.max(users, 2);
  return Math.log((n + 1) / (Math.min(Math.max(df, 1), n) + 1)) + 1;
}

function shares(m: Record<string, number> | undefined): Map<string, number> {
  const out = new Map<string, number>();
  if (!m) return out;
  const total = Object.values(m).reduce((a, b) => a + b, 0);
  if (total <= 0) return out;
  for (const [k, v] of Object.entries(m)) if (v > 0) out.set(k, v / total);
  return out;
}

/** Σ min(a,b)·w / Σ max(a,b)·w over the union of keys, on share-normalised vectors. */
export function weightedJaccard(
  a: Record<string, number>,
  b: Record<string, number>,
  weight: (key: string) => number = () => 1,
): number {
  const sa = shares(a);
  const sb = shares(b);
  if (!sa.size || !sb.size) return 0;
  let num = 0;
  let den = 0;
  for (const k of new Set([...sa.keys(), ...sb.keys()])) {
    const x = sa.get(k) ?? 0;
    const y = sb.get(k) ?? 0;
    const w = weight(k);
    num += Math.min(x, y) * w;
    den += Math.max(x, y) * w;
  }
  return den > 0 ? num / den : 0;
}

/** Σ_shared w / min(Σ_A w, Σ_B w): 1 when the smaller collection is fully contained in the other. */
export function weightedOverlap(a: string[], b: string[], weight: (key: string) => number = () => 1): number {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  const wa = a.reduce((s, k) => s + weight(k), 0);
  const wb = b.reduce((s, k) => s + weight(k), 0);
  const shared = a.filter((k) => setB.has(k)).reduce((s, k) => s + weight(k), 0);
  return shared / Math.min(wa, wb);
}

export function histogramIntersection(a: Record<string, number> | undefined, b: Record<string, number> | undefined): number {
  const sa = shares(a);
  const sb = shares(b);
  let s = 0;
  for (const [k, x] of sa) s += Math.min(x, sb.get(k) ?? 0);
  return s;
}

/** 1 when two listeners explore, diversify and look back equally; 0 at opposite extremes. */
export function styleSimilarity(a: TasteProfile, b: TasteProfile): number | null {
  if (!a.dna || !b.dna) return null;
  const pairs: [number, number][] = [
    [a.dna.diversity, b.dna.diversity],
    [a.dna.exploration, b.dna.exploration],
  ];
  if (a.dna.nostalgia !== null && b.dna.nostalgia !== null) pairs.push([a.dna.nostalgia, b.dna.nostalgia]);
  const diff = pairs.reduce((s, [x, y]) => s + Math.abs(x - y) / 100, 0) / pairs.length;
  return 1 - diff;
}

export function scoreMatch(a: TasteProfile, b: TasteProfile, stats: CorpusStats): MatchDetails {
  const artistIdf = (k: string) => idf(stats.artistDf.get(k) ?? 1, stats.users);
  const trackIdf = (k: string) => idf(stats.trackDf.get(k) ?? 1, stats.users);
  const genreIdf = (k: string) => idf(stats.genreDf.get(k) ?? 1, stats.users);

  const artistCounts = (p: TasteProfile) => Object.fromEntries(Object.entries(p.artists).map(([k, v]) => [k, v.count]));
  const fa = familiesOf(a);
  const fb = familiesOf(b);

  const hasGenres = Object.keys(fa).length > 0 && Object.keys(fb).length > 0;
  const hasDecades = Object.keys(a.decades).length > 0 && Object.keys(b.decades).length > 0;
  const hasLanguages =
    (a.languageCoverage ?? 0) >= LANGUAGE_MIN_COVERAGE && (b.languageCoverage ?? 0) >= LANGUAGE_MIN_COVERAGE;

  const components: Record<Signal, number | null> = {
    artists: weightedJaccard(artistCounts(a), artistCounts(b), artistIdf),
    tracks: weightedOverlap(Object.keys(a.tracks), Object.keys(b.tracks), trackIdf),
    genres: hasGenres ? weightedJaccard(fa, fb, genreIdf) : null,
    decades: hasDecades ? histogramIntersection(a.decades, b.decades) : null,
    languages: hasLanguages ? histogramIntersection(a.languages, b.languages) : null,
    style: styleSimilarity(a, b),
  };

  let num = 0;
  let den = 0;
  for (const signal of Object.keys(WEIGHTS) as Signal[]) {
    const value = components[signal];
    if (value === null) continue; // missing signal: re-normalise over the rest
    num += WEIGHTS[signal] * value;
    den += WEIGHTS[signal];
  }
  const raw = den > 0 ? num / den : 0;
  const score = Math.round(100 * Math.pow(Math.min(Math.max(raw, 0), 1), CALIBRATION_EXPONENT));

  // Shared items, niche first (by min share × idf).
  const sa = shares(artistCounts(a));
  const sb = shares(artistCounts(b));
  const sharedArtistKeys = [...sa.keys()]
    .filter((k) => sb.has(k))
    .sort((x, y) => Math.min(sb.get(y)!, sa.get(y)!) * artistIdf(y) - Math.min(sb.get(x)!, sa.get(x)!) * artistIdf(x));
  const sharedTrackKeys = Object.keys(a.tracks)
    .filter((k) => k in b.tracks)
    .sort((x, y) => trackIdf(y) - trackIdf(x));

  // Genres: prefer fine genres both users have; fall back to shared families.
  const ga = shares(a.genres);
  const gb = shares(b.genres);
  const sharedFine = [...ga.keys()].filter((k) => gb.has(k)).sort((x, y) => Math.min(ga.get(y)!, gb.get(y)!) - Math.min(ga.get(x)!, gb.get(x)!));
  const sfa = shares(fa);
  const sfb = shares(fb);
  const sharedFamilyKeys = [...sfa.keys()]
    .filter((k) => sfb.has(k))
    .sort((x, y) => Math.min(sfa.get(y)!, sfb.get(y)!) * genreIdf(y) - Math.min(sfa.get(x)!, sfb.get(x)!) * genreIdf(x));
  const sharedGenres = (sharedFine.length >= 2 ? sharedFine : [...sharedFine, ...sharedFamilyKeys.filter((f) => !sharedFine.includes(f))]).slice(0, TOP_SHARED);

  const sharedArtists = sharedArtistKeys.slice(0, TOP_SHARED).map((k) => ({
    name: a.artists[k].name,
    imageUrl: a.artists[k].imageUrl ?? b.artists[k].imageUrl ?? null,
  }));
  const sharedTracks = sharedTrackKeys.slice(0, TOP_SHARED).map((k) => ({ name: a.tracks[k].name, artist: a.tracks[k].artist, art: a.tracks[k].art }));
  const sharedDecade = topSharedDecade(a, b);
  const sharedLanguages = hasLanguages
    ? [...shares(a.languages).entries()]
        .filter(([l, x]) => Math.min(x, shares(b.languages).get(l) ?? 0) >= 0.1)
        .map(([l]) => l)
        .slice(0, 3)
    : [];

  const nicheArtists = sharedArtistKeys.filter((k) => !isMainstream(stats.artistDf.get(k), stats.users)).map((k) => a.artists[k].name);
  const nicheGenres = sharedGenres.filter((g) => !isMainstream(stats.genreDf.get(g), stats.users));

  return {
    score,
    raw: Math.round(raw * 10000) / 10000,
    components: roundComponents(components),
    sharedArtists,
    sharedArtistCount: sharedArtistKeys.length,
    sharedTracks,
    sharedTrackCount: sharedTrackKeys.length,
    sharedGenres,
    sharedDecade,
    sharedLanguages,
    reasons: buildReasons({
      sharedArtistCount: sharedArtistKeys.length,
      sharedTrackCount: sharedTrackKeys.length,
      genre: nicheGenres[0] ?? sharedGenres[0] ?? null,
      decade: sharedDecade,
      languages: sharedLanguages,
      style: components.style,
      a,
      b,
    }),
    highlight: highlightOf(sharedArtistKeys, sharedTrackKeys, a, stats),
    explanation: explain(a, b, { artists: nicheArtists, genres: nicheGenres, mainstreamArtists: sharedArtistKeys.map((k) => a.artists[k].name) }),
  };
}

function topSharedDecade(a: TasteProfile, b: TasteProfile): string | null {
  const da = shares(a.decades);
  const db = shares(b.decades);
  let decade: string | null = null;
  let best = DECADE_MENTION_MIN_SHARE;
  for (const [d, x] of da) {
    const m = Math.min(x, db.get(d) ?? 0);
    if (m >= best) {
      best = m;
      decade = d;
    }
  }
  return decade;
}

export function buildReasons(x: {
  sharedArtistCount: number;
  sharedTrackCount: number;
  genre: string | null;
  decade: string | null;
  languages: string[];
  style: number | null;
  a: TasteProfile;
  b: TasteProfile;
}): string[] {
  const out: string[] = [];
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (x.sharedArtistCount) out.push(`Share ${plural(x.sharedArtistCount, "artist", "artists")}`);
  if (x.sharedTrackCount) out.push(`Have ${plural(x.sharedTrackCount, "song", "songs")} in common`);
  if (x.genre && x.decade) out.push(`Both into ${x.decade} ${x.genre}`);
  else if (x.genre) out.push(`Both enjoy ${x.genre}`);
  else if (x.decade) out.push(`Both lean on the ${x.decade}`);
  if (x.languages.length) out.push(`Both listen in ${x.languages.join(" and ")}`);
  if (x.style !== null && x.style >= 0.85) {
    const explorer = (x.a.dna.exploration + x.b.dna.exploration) / 2 >= 55;
    out.push(explorer ? "Explore music in a similar way: lots of one-off finds" : "Similar listening style: loyal to favourites");
  }
  return out.slice(0, 5);
}

function highlightOf(sharedArtistKeys: string[], sharedTrackKeys: string[], a: TasteProfile, stats: CorpusStats): string | null {
  const track = sharedTrackKeys[0];
  const artist = sharedArtistKeys[0];
  const rareTrack = track && (stats.trackDf.get(track) ?? 2) <= 2 && stats.users >= 3;
  if (rareTrack) return `You're the only two here with "${a.tracks[track].name}" by ${a.tracks[track].artist}`;
  if (track) return `"${a.tracks[track].name}" by ${a.tracks[track].artist} is in both your playlists`;
  if (artist) {
    const rare = (stats.artistDf.get(artist) ?? 2) <= 2 && stats.users >= 3;
    return rare ? `You're the only two here into ${a.artists[artist].name}` : `You both have ${a.artists[artist].name} in rotation`;
  }
  return null;
}

/** True when at least MAINSTREAM_SHARE of users have this item (only judged once the user base is big enough). */
export function isMainstream(df: number | undefined, users: number): boolean {
  if (users < MAINSTREAM_MIN_USERS) return false;
  return (df ?? 0) / users >= MAINSTREAM_SHARE;
}

/**
 * One-liner like "You both love 2010s indie and Arijit Singh".
 * Uses only non-mainstream artists/genres, so a pair that just shares chart hits
 * gets an honest line instead of "You both love pop and Dua Lipa".
 */
export function explain(
  a: TasteProfile,
  b: TasteProfile,
  shared: { artists: string[]; genres: string[]; mainstreamArtists?: string[] },
): string {
  const decade = topSharedDecade(a, b);
  const [a1, a2] = shared.artists;
  const genre = shared.genres[0];

  if (decade && genre && a1) return `You both love ${decade} ${genre} and ${a1}`;
  if (genre && a1) return `You both love ${genre} and ${a1}`;
  if (a1 && a2) return `You both love ${a1} and ${a2}`;
  if (a1) return `You both love ${a1}`;
  if (decade && genre) return `You're both deep into ${decade} ${genre}`;
  if (genre) return `You're both into ${genre}`;
  const hit = shared.mainstreamArtists?.[0];
  if (hit) return `Mostly the big hits in common, like ${hit}. Swap some deep cuts!`;
  if (decade) return `You both live in the ${decade}`;
  return "Different worlds, so you could swap some great recommendations";
}

function roundComponents(c: Record<Signal, number | null>) {
  const out = {} as Record<Signal, number | null>;
  for (const [k, v] of Object.entries(c)) out[k as Signal] = v === null ? null : Math.round(v * 1000) / 1000;
  return out;
}
