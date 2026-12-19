/**
 * Musical compatibility between two taste profiles. All tuning knobs live here.
 * Platform-independent: it only sees canonical artist/track keys, genres, eras,
 * languages and DNA scores, never platform ids.
 *
 *   raw   = confidence · Σ weight_i · signal_i / Σ weight_i      (over the signals both users have)
 *   score = round(100 · raw ^ CALIBRATION_EXPONENT)
 *
 * Specific evidence (the things that actually connect two people), each in 0..1:
 *   artists   – cosine over artists: log song count × IDF, so one shared rarity beats many shared
 *               hits, fifty songs by one artist don't drown the rest, and a small library can match a big one
 *   tracks    – cosine over canonical songs × IDF; songs kept in several playlists count extra
 *
 * Broad evidence counts only for what it says BEYOND the average pair here (see aboveTypical):
 *   genres    – genre mix, as families and as fine genres
 *   decades   – histogram intersection of release-decade shares
 *   languages – histogram intersection of best-guess language shares
 *   style     – closeness of diversity, exploration and nostalgia scores
 * Two people who both play 2010s pop look alike on paper, but so does nearly everyone.
 *
 * The mix was chosen by splitting real libraries in two and checking how often each half finds
 * the other among all listeners (see README, "How the match score works").
 *
 * IDF ("inverse document frequency") is computed over all discoverable users:
 *   idf(x) = ln((N + 1) / (df(x) + 1)) + 1
 * This does NOT reward obscurity by itself: rare artists you don't share weigh more in
 * the denominator, so two niche listeners with nothing in common still score low.
 *
 * Confidence scales the score down while either library has fewer than CONFIDENT_TRACKS songs.
 */
import type { TasteProfile } from "./profile";

export const WEIGHTS = {
  artists: 0.35,
  tracks: 0.12,
  genres: 0.35,
  decades: 0.08,
  languages: 0.05,
  style: 0.05,
} as const;

/** < 1 lifts scores so they read naturally. Doesn't change anyone's order. */
export const CALIBRATION_EXPONENT = 0.5;
/** < 1 lifts partial overlap, so a healthy handful of shared songs isn't lost inside two big libraries. */
const OVERLAP_SOFTNESS = 0.8;
/** > 1 keeps a fairly similar genre mix from counting like a really similar one. */
const GENRE_SHARPNESS = 1.5;
/** With fewer songs than this in either library, the score is scaled down: there's too little to go on. */
export const CONFIDENT_TRACKS = 25;
/** The typical pair is measured over at most this many pairs, spread evenly over the community. */
export const TYPICAL_MAX_PAIRS = 500;
/** Fewer listeners than this and there is no meaningful "typical pair" to compare with. */
export const TYPICAL_MIN_USERS = 5;
/** When the typical pair is closer to identical than this, the signal can't tell people apart and its weight fades to nothing. */
const TYPICAL_MIN_ROOM = 0.08;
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
  /** How alike the average pair of listeners already is, per broad signal. */
  typical: Record<BroadSignal, number>;
}

/** Signals nearly everyone shares to some degree. */
type BroadSignal = "genres" | "decades" | "languages" | "style";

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
  return { users: profiles.length, artistDf, trackDf, genreDf, typical: typicalPair(profiles) };
}

/** Mean of each broad signal over pairs of listeners: the resemblance you'd get by picking two at random. */
function typicalPair(profiles: TasteProfile[]): Record<BroadSignal, number> {
  const sums = { genres: [0, 0], decades: [0, 0], languages: [0, 0], style: [0, 0] };
  const n = profiles.length;
  if (n >= TYPICAL_MIN_USERS) {
    // Pair everyone with their 1st, 2nd, 3rd… neighbour until the budget is spent, so every listener is represented.
    let budget = Math.max(TYPICAL_MAX_PAIRS, n);
    for (let gap = 1; gap <= n / 2 && budget > 0; gap++) {
      for (let i = 0; i < n && budget > 0; i++) {
        const j = (i + gap) % n;
        if (gap * 2 === n && i >= j) continue; // the last ring would visit each pair twice
        budget--;
        const broad = broadSignals(profiles[i], profiles[j]);
        for (const k of Object.keys(sums) as BroadSignal[]) {
          const v = broad[k];
          if (v === null) continue;
          sums[k][0] += v;
          sums[k][1]++;
        }
      }
    }
  }
  const mean = ([total, count]: number[]) => (count ? total / count : 0);
  return { genres: mean(sums.genres), decades: mean(sums.decades), languages: mean(sums.languages), style: mean(sums.style) };
}

/** How much a broad signal can still say here: 1 normally, 0 when everyone is the same. */
function room(typical: number): number {
  return Math.min(1, (1 - typical) / TYPICAL_MIN_ROOM);
}

/** 0 when no more alike than the average pair, 1 when identical. */
export function aboveTypical(value: number | null, typical: number): number | null {
  if (value === null || 1 - typical < 1e-6) return null;
  return Math.max(0, (value - typical) / (1 - typical));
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

/** Cosine of two non-negative vectors: 1 for the same mix, 0 with nothing in common, whatever their sizes. */
export function cosine(a: Map<string, number>, b: Map<string, number>): number {
  const norm = (m: Map<string, number>) => Math.sqrt([...m.values()].reduce((s, x) => s + x * x, 0));
  const size = norm(a) * norm(b);
  if (!size) return 0;
  let dot = 0;
  for (const [k, x] of a) dot += x * (b.get(k) ?? 0);
  return Math.min(1, dot / size);
}

function weighted(m: Record<string, number>, value: (n: number, key: string) => number): Map<string, number> {
  return new Map(Object.entries(m).map(([k, n]) => [k, value(n, k)]));
}

/**
 * Genre mix compared twice, as families and as fine genres. Cosine of square-rooted shares
 * (Bhattacharyya), which lets the smaller genres speak too, not just the biggest one.
 */
function genreSimilarity(a: TasteProfile, b: TasteProfile): number | null {
  const roots = (m: Record<string, number>) => new Map([...shares(m)].map(([k, v]) => [k, Math.sqrt(v)]));
  const compare = (x: Record<string, number>, y: Record<string, number>) => {
    const [rx, ry] = [roots(x), roots(y)];
    return rx.size && ry.size ? cosine(rx, ry) : null;
  };
  const parts = [compare(familiesOf(a), familiesOf(b)), compare(a.genres ?? {}, b.genres ?? {})].filter((x): x is number => x !== null);
  return parts.length ? parts.reduce((s, x) => s + x, 0) / parts.length : null;
}

function comparableLanguages(a: TasteProfile, b: TasteProfile): boolean {
  return (a.languageCoverage ?? 0) >= LANGUAGE_MIN_COVERAGE && (b.languageCoverage ?? 0) >= LANGUAGE_MIN_COVERAGE;
}

/** The broad signals before they're compared with the typical pair. */
function broadSignals(a: TasteProfile, b: TasteProfile): Record<BroadSignal, number | null> {
  const hasDecades = Object.keys(a.decades).length > 0 && Object.keys(b.decades).length > 0;
  return {
    genres: genreSimilarity(a, b),
    decades: hasDecades ? histogramIntersection(a.decades, b.decades) : null,
    languages: comparableLanguages(a, b) ? histogramIntersection(a.languages, b.languages) : null,
    style: styleSimilarity(a, b),
  };
}

/** 1 once both libraries are big enough to judge; less while either is tiny. */
export function confidence(a: TasteProfile, b: TasteProfile): number {
  return Math.min(1, Math.sqrt(Math.min(a.trackCount, b.trackCount) / CONFIDENT_TRACKS));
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

  const broad = broadSignals(a, b);
  const hasLanguages = broad.languages !== null;
  const artistVector = (p: TasteProfile) => weighted(artistCounts(p), (n, k) => Math.log1p(n) * artistIdf(k));
  const trackVector = (p: TasteProfile) =>
    weighted(Object.fromEntries(Object.entries(p.tracks).map(([k, t]) => [k, t.appearances ?? 1])), (n, k) => Math.log1p(n) * trackIdf(k));

  const genres = aboveTypical(broad.genres, stats.typical.genres);
  const components: Record<Signal, number | null> = {
    artists: cosine(artistVector(a), artistVector(b)) ** OVERLAP_SOFTNESS,
    tracks: cosine(trackVector(a), trackVector(b)) ** OVERLAP_SOFTNESS,
    genres: genres === null ? null : genres ** GENRE_SHARPNESS,
    decades: aboveTypical(broad.decades, stats.typical.decades),
    languages: aboveTypical(broad.languages, stats.typical.languages),
    style: aboveTypical(broad.style, stats.typical.style),
  };

  let num = 0;
  let den = 0;
  for (const signal of Object.keys(WEIGHTS) as Signal[]) {
    const value = components[signal];
    if (value === null) continue; // missing signal: re-normalise over the rest
    const weight = WEIGHTS[signal] * (signal === "artists" || signal === "tracks" ? 1 : room(stats.typical[signal]));
    num += weight * value;
    den += weight;
  }
  const sure = confidence(a, b);
  const raw = den > 0 ? (sure * num) / den : 0;
  const score = Math.round(100 * Math.pow(Math.min(Math.max(raw, 0), 1), CALIBRATION_EXPONENT));

  // Shared items, niche first (by min share × idf).
  const sa = shares(artistCounts(a));
  const sb = shares(artistCounts(b));
  const sharedArtistKeys = [...sa.keys()]
    .filter((k) => sb.has(k))
    .sort((x, y) => Math.min(sb.get(y)!, sa.get(y)!) * artistIdf(y) - Math.min(sb.get(x)!, sa.get(x)!) * artistIdf(x));
  // Songs: rarest first, then the ones both keep coming back to.
  const trackWeight = (k: string) => trackIdf(k) * Math.log1p(Math.min(a.tracks[k].appearances ?? 1, b.tracks[k].appearances ?? 1));
  const sharedTrackKeys = Object.keys(a.tracks)
    .filter((k) => k in b.tracks)
    .sort((x, y) => trackWeight(y) - trackWeight(x));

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
      style: broad.style,
      early: sure < 1,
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
  /** One library is still too small for a confident score. */
  early?: boolean;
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
  if (x.early) return [...out.slice(0, 4), "Early read: there are only a few songs to compare so far"];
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
