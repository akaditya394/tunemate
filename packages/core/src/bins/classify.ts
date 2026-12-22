/**
 * Dusty Bins: deciding which rare songs are worth digging up, and why.
 *
 * Pure functions (no database) so the rules can be unit-tested. Rarity alone is not enough:
 * a song only makes it into a bin when there is a reason to dig it out, and that reason is
 * shown on the card. Songs that are merely unpopular, with nothing else going for them, stay out.
 */

export const BIN_CATEGORIES = [
  { id: "forgotten_classic", label: "Forgotten Classics", short: "Forgotten classic", emoji: "🕰️", bg: "bg-riso-yellow", fg: "text-vinyl" },
  { id: "deep_cut", label: "Deep Cuts", short: "Deep cut", emoji: "🔪", bg: "bg-riso-red", fg: "text-vinyl" },
  { id: "underground", label: "Underground Discoveries", short: "Underground", emoji: "🕳️", bg: "bg-riso-blue", fg: "text-cream" },
  { id: "rare_find", label: "Rare Finds", short: "Rare find", emoji: "🧭", bg: "bg-riso-green", fg: "text-vinyl" },
  { id: "hidden_gem", label: "Hidden Gems", short: "Hidden gem", emoji: "💎", bg: "bg-riso-pink", fg: "text-vinyl" },
] as const;
export type BinCategory = (typeof BIN_CATEGORIES)[number]["id"];
export const binCategory = (id: string) => BIN_CATEGORIES.find((c) => c.id === id) ?? BIN_CATEGORIES[4];
export const isBinCategory = (x: unknown): x is BinCategory => BIN_CATEGORIES.some((c) => c.id === x);

/** A song counts as rare when at most this many members have it (fewer while the community is tiny). */
export function rareMax(poolUsers: number): number {
  return poolUsers < 5 ? 1 : 2;
}
/** Below this many contributing members, rarity means nothing and the bins stay empty. */
export const MIN_POOL_USERS = 3;
export const CLASSIC_AGE = 25;
export const RARE_FAMILY_SHARE = 0.06;
const MAX_DURATION_MS = 15 * 60_000; // longer than this is a mix, album rip or podcast, not a song
/** Placeholder credits from uploads ("Various Artists", a channel called "Instrumental"): not an artist anyone discovered. */
const GENERIC_ARTIST = /^(unknown( artist)?|various( artists)?|instrumental|karaoke|lyrics?|music|official|topic|va|n\/a|-)$/i;
const NOT_A_SONG =/\b(full album|podcast|episode|audiobook|mix(tape)? 20\d\d|nonstop|jukebox|\d+\s*hours?)\b/i;

export interface BinCandidate {
  key: string;
  title: string;
  artist: string;
  artistKey: string;
  year: number | null;
  family: string | null;
  durationMs: number | null;
  /** Members (in the pool) who have this song. */
  owners: number;
  /** Members (in the pool) who have any song by this artist. */
  artistOwners: number;
  /** Songs by this artist across the pool. */
  artistSongs: number;
}

export interface PoolStats {
  users: number;
  /** Share of pool songs in each genre family (0..1). */
  familyShare: Map<string, number>;
  nowYear: number;
}

export interface Classified {
  category: BinCategory;
  reason: string;
  score: number;
}

const people = (n: number) => `${n} listener${n === 1 ? "" : "s"}`;

/** Returns why this song belongs in a bin, or null when it doesn't. */
export function classify(c: BinCandidate, pool: PoolStats): Classified | null {
  if (pool.users < MIN_POOL_USERS) return null;
  if (c.owners < 1 || c.owners > rareMax(pool.users)) return null;
  if (!c.title.trim() || !c.artistKey || GENERIC_ARTIST.test(c.artist.trim())) return null;
  if ((c.durationMs ?? 0) > MAX_DURATION_MS || NOT_A_SONG.test(c.title)) return null;

  const age = c.year ? pool.nowYear - c.year : null;
  const famShare = c.family ? pool.familyShare.get(c.family) ?? 0 : null;
  const only = c.owners === 1 ? "only one listener here has it" : `only ${people(c.owners)} here have it`;

  // Score orders the bins: rarer song, rarer artist, older and from a quieter genre ranks higher.
  const score =
    40 * (1 - c.owners / pool.users) +
    25 * (1 - Math.min(c.artistOwners / pool.users, 1)) +
    (age !== null ? 15 * Math.min(Math.max(age, 0), 40) / 40 : 0) +
    (famShare !== null ? 10 * (1 - Math.min(famShare / 0.3, 1)) : 0) +
    (c.year ? 5 : 0) +
    (c.family ? 5 : 0);
  const round = (n: number) => Math.round(n * 10) / 10;

  if (age !== null && age >= CLASSIC_AGE) {
    return { category: "forgotten_classic", reason: `From ${c.year}, and ${only}.`, score: round(score + 5) };
  }
  if (c.artistOwners >= 2 && c.artistOwners > c.owners) {
    return {
      category: "deep_cut",
      reason: `${people(c.artistOwners)} have ${c.artist} in their playlists, but ${c.owners === 1 ? "only one has" : `only ${c.owners} have`} this one.`,
      score: round(score),
    };
  }
  if (c.artistOwners === c.owners && c.artistSongs <= 3) {
    return { category: "underground", reason: `Nobody else on TuneMate listens to ${c.artist}.`, score: round(score + 3) };
  }
  if (c.family && famShare !== null && famShare < RARE_FAMILY_SHARE) {
    return {
      category: "rare_find",
      reason: `${capitalise(c.family)} is only ${Math.max(1, Math.round(famShare * 100))}% of the songs on TuneMate.`,
      score: round(score),
    };
  }
  // A hidden gem needs more than being unloved: one owner, a barely-known artist, and enough
  // metadata to say what it is.
  if (c.owners === 1 && c.artistOwners <= 2 && c.family && c.year) {
    return { category: "hidden_gem", reason: `Filed under ${c.family}, from ${c.year}, and ${only}.`, score: round(score) };
  }
  return null;
}

export function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Share of the pool's songs a bin may hold: when the community is small almost everything is "rare", so only the strongest finds go in. */
export const MAX_BIN_SHARE = 0.35;
export const MIN_BIN_SIZE = 60;

/** Keeps the highest-scoring finds, at most MAX_BIN_SHARE of the pool (but never fewer than MIN_BIN_SIZE). */
export function capBins<T extends { score: number }>(rows: T[], poolSongs: number): T[] {
  const limit = Math.max(MIN_BIN_SIZE, Math.floor(poolSongs * MAX_BIN_SHARE));
  return [...rows].sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * Picks a song's genre family from its noisy tags: the family most tags agree on, ties going
 * to the more common family in the pool. Being conservative here means a song is never called a
 * rare-genre find on the strength of one stray tag.
 */
export function pickFamily(families: (string | null)[], poolCount: Map<string, number>): string | null {
  const votes = new Map<string, number>();
  for (const f of families) if (f) votes.set(f, (votes.get(f) ?? 0) + 1);
  let best: string | null = null;
  for (const [f, v] of votes) {
    const b = best ? votes.get(best)! : -1;
    if (v > b || (v === b && (poolCount.get(f) ?? 0) > (poolCount.get(best!) ?? 0))) best = f;
  }
  return best;
}

/** Deterministic 0..1 hash, so a member's bin is stable for the day but differs between members. */
export function seeded(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}
