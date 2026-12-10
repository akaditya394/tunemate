/**
 * Builds a user's taste profile ("Musical DNA") from the tracks in their playlists.
 * Pure functions: no DB or network, so it is easy to test.
 *
 * Everything here describes what is IN the user's playlists. No platform gives us
 * play counts we use, so "appears in 3 playlists" never becomes "you play it a lot".
 */
import { artistKey, canonicalTrackKey, cleanArtistName, decadeOf, expandGenre, genreFamily, guessLanguage } from "@/lib/music/normalize";

export interface TasteTrackInput {
  name: string;
  albumArtUrl: string | null;
  releaseYear: number | null;
  isrc: string | null;
  /** Genres of the song itself; when present they're used instead of the artists' genres. */
  genres?: string[];
  /** Which playlist this row came from, to count cross-playlist appearances. */
  playlistId?: string;
  artists: { name: string; genres: string[]; imageUrl: string | null }[];
}

export interface ProfileArtist {
  name: string;
  /** Tracks by this artist across the user's playlists (featured credits count half). */
  count: number;
  imageUrl: string | null;
}

export interface ProfileTrack {
  name: string;
  artist: string;
  art: string | null;
  /** In how many of the user's playlists the song appears. */
  appearances?: number;
}

export interface Vibe {
  label: string;
  emoji: string;
  description: string;
  tags: string[];
}

export interface Dna {
  /** 0–100: spread across genre families and artists. */
  diversity: number;
  /** 0–100: long tail of artists, breadth of eras and genres. */
  exploration: number;
  /** 0–100 or null (too few dated tracks): share of songs released 15+ years ago. */
  nostalgia: number | null;
  /** 0–100 or null (too few listeners to judge): how rarely other Tunemate listeners share your artists. */
  niche: number | null;
}

export interface Personality {
  id: string;
  name: string;
  emoji: string;
  reason: string;
}

export interface TasteProfile {
  version: 2;
  playlistCount: number;
  trackCount: number;
  artistCount: number;
  artists: Record<string, ProfileArtist>;
  tracks: Record<string, ProfileTrack>;
  /** Fine-grained genres as the platforms reported them (normalised). */
  genres: Record<string, number>;
  /** Cross-platform genre families. Used for matching. */
  families: Record<string, number>;
  decades: Record<string, number>;
  /** Best-guess languages (from title scripts and genres). */
  languages: Record<string, number>;
  /** Share of tracks we could guess a language for (0..1). */
  languageCoverage: number;
  topArtists: (ProfileArtist & { key: string })[];
  topGenres: { name: string; share: number }[];
  topFamilies: { name: string; share: number }[];
  decadeSpread: { decade: string; share: number }[];
  languageSpread: { language: string; share: number }[];
  /** Songs that appear in more than one playlist. */
  repeatTracks: (ProfileTrack & { key: string })[];
  dna: Dna;
  personality: Personality;
  vibe: Vibe;
}

export const FEATURED_ARTIST_WEIGHT = 0.5;
/** A song counts toward nostalgia when released at least this many years ago. */
export const NOSTALGIA_YEARS = 15;
/** Fewer dated tracks than this and the nostalgia score is withheld. */
export const MIN_DATED_TRACKS = 5;

export function buildTasteProfile(tracks: TasteTrackInput[], playlistCount: number, now = new Date()): TasteProfile {
  const artists: Record<string, ProfileArtist> = {};
  const trackMap: Record<string, ProfileTrack & { playlists: Set<string> }> = {};
  const genres: Record<string, number> = {};
  const families: Record<string, number> = {};
  const decades: Record<string, number> = {};
  const languages: Record<string, number> = {};
  const primaryArtistTracks: Record<string, number> = {};
  const titles: string[] = [];
  let datedTracks = 0;
  let oldTracks = 0;
  let languageGuessed = 0;
  const cutoff = now.getFullYear() - NOSTALGIA_YEARS;

  for (const t of tracks) {
    if (!t.artists.length) continue;
    const main = t.artists[0];
    const key = canonicalTrackKey(t.name, main.name);
    const existing = trackMap[key];
    if (existing) {
      // Duplicate (same song in another playlist, or another version/platform): count the
      // appearance but don't let it inflate artists, genres or eras.
      if (t.playlistId) existing.playlists.add(t.playlistId);
      if (!existing.art && t.albumArtUrl) existing.art = t.albumArtUrl;
      continue;
    }
    trackMap[key] = {
      name: t.name,
      artist: cleanArtistName(main.name),
      art: t.albumArtUrl,
      playlists: new Set(t.playlistId ? [t.playlistId] : []),
    };
    titles.push(t.name);

    const trackGenres = new Set<string>();
    t.artists.forEach((a, i) => {
      const k = artistKey(a.name);
      if (!k) return;
      const w = i === 0 ? 1 : FEATURED_ARTIST_WEIGHT;
      const entry = (artists[k] ??= { name: cleanArtistName(a.name), count: 0, imageUrl: null });
      entry.count += w;
      if (!entry.imageUrl && a.imageUrl) entry.imageUrl = a.imageUrl;
      if (!t.genres?.length) a.genres.flatMap(expandGenre).forEach((g) => trackGenres.add(g));
      if (i === 0) primaryArtistTracks[k] = (primaryArtistTracks[k] ?? 0) + 1;
    });
    t.genres?.flatMap(expandGenre).forEach((g) => trackGenres.add(g));
    // Each track adds 1 unit of genre weight, split across its genres (and families).
    if (trackGenres.size) {
      const share = 1 / trackGenres.size;
      trackGenres.forEach((g) => (genres[g] = (genres[g] ?? 0) + share));
      const fams = new Set([...trackGenres].map(genreFamily).filter((f): f is string => !!f));
      fams.forEach((f) => (families[f] = (families[f] ?? 0) + 1 / fams.size));
    }
    const d = decadeOf(t.releaseYear);
    if (d) {
      decades[d] = (decades[d] ?? 0) + 1;
      datedTracks++;
      if (t.releaseYear! <= cutoff) oldTracks++;
    }
    const lang = guessLanguage(t.name, [...trackGenres]);
    if (lang) {
      languages[lang] = (languages[lang] ?? 0) + 1;
      languageGuessed++;
    }
  }

  const trackCount = Object.keys(trackMap).length;
  const tracksOut: Record<string, ProfileTrack> = {};
  for (const [k, t] of Object.entries(trackMap)) {
    tracksOut[k] = { name: t.name, artist: t.artist, art: t.art, appearances: Math.max(1, t.playlists.size) };
  }

  const topArtists = Object.entries(artists)
    .map(([key, a]) => ({ key, ...a }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const topGenres = spread(genres, 8).map(([name, share]) => ({ name, share }));
  const topFamilies = spread(families, 8).map(([name, share]) => ({ name, share }));
  const decadeTotal = sum(Object.values(decades));
  const decadeSpread = Object.entries(decades)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([decade, n]) => ({ decade, share: round(n / decadeTotal) }));
  const languageSpread = spread(languages, 6).map(([language, share]) => ({ language, share }));
  const repeatTracks = Object.entries(tracksOut)
    .filter(([, t]) => (t.appearances ?? 1) > 1)
    .sort((a, b) => (b[1].appearances ?? 1) - (a[1].appearances ?? 1))
    .slice(0, 8)
    .map(([key, t]) => ({ key, ...t }));

  const dna: Dna = {
    diversity: diversityScore(families, artists, trackCount),
    exploration: explorationScore(primaryArtistTracks, decades, genres),
    nostalgia: datedTracks >= MIN_DATED_TRACKS ? Math.round((100 * oldTracks) / datedTracks) : null,
    niche: null, // needs the whole community; filled in by lib/matching.ts
  };

  const profile: TasteProfile = {
    version: 2,
    playlistCount,
    trackCount,
    artistCount: Object.keys(artists).length,
    artists,
    tracks: tracksOut,
    genres,
    families,
    decades,
    languages,
    languageCoverage: trackCount ? round(languageGuessed / trackCount) : 0,
    topArtists,
    topGenres,
    topFamilies,
    decadeSpread,
    languageSpread,
    repeatTracks,
    dna,
    personality: { id: "listener", name: "The Listener", emoji: "🎧", reason: "" },
    vibe: describeVibe(genres, decades),
  };
  profile.personality = pickPersonality(profile, titles);
  return profile;
}

// ---------------------------------------------------------------------------
// DNA scores
// ---------------------------------------------------------------------------

/** Spread across genre families (entropy) blended with how many different artists make up the library. */
export function diversityScore(families: Record<string, number>, artists: Record<string, ProfileArtist>, trackCount: number): number {
  if (!trackCount) return 0;
  const famValues = Object.values(families);
  const famEntropy = famValues.length >= 2 ? normalizedEntropy(famValues) * Math.min(1, famValues.length / 6) : 0;
  const artistSpread = Math.min(1, (Object.keys(artists).length / trackCount) * 1.25);
  return Math.round(100 * (0.6 * famEntropy + 0.4 * artistSpread));
}

/** Long tail (artists you have just one song by), breadth of eras and of genres. */
export function explorationScore(
  primaryArtistTracks: Record<string, number>,
  decades: Record<string, number>,
  genres: Record<string, number>,
): number {
  const counts = Object.values(primaryArtistTracks);
  if (!counts.length) return 0;
  const longTail = counts.filter((n) => n === 1).length / counts.length;
  const decadeTotal = sum(Object.values(decades));
  const eras = decadeTotal ? Object.values(decades).filter((n) => n / decadeTotal >= 0.05).length : 0;
  const eraBreadth = Math.min(1, eras / 5);
  const genreBreadth = Math.min(1, Object.keys(genres).length / 12);
  return Math.round(100 * (0.5 * longTail + 0.25 * eraBreadth + 0.25 * genreBreadth));
}

/** Share of the user's artists that few other listeners have (0–100). Null until there are enough listeners. */
export function nicheScore(artistKeys: string[], artistDf: Map<string, number>, users: number, minUsers = 8): number | null {
  if (users < minUsers || !artistKeys.length) return null;
  // An artist is "rare" here when at most 10% of listeners (and at least the user) have them.
  const rareLimit = Math.max(1, Math.floor(users * 0.1));
  const rare = artistKeys.filter((k) => (artistDf.get(k) ?? 1) <= rareLimit).length;
  return Math.round((100 * rare) / artistKeys.length);
}

// ---------------------------------------------------------------------------
// Personality
// ---------------------------------------------------------------------------

const ROMANTIC_WORDS = /\b(love|lover|heart|kiss|darling|baby|forever|romance|crush|honey|valentine)\b|dil|pyaar|pyar|ishq|mohabbat|prem|saiyaan|jaan\b/i;
const MELANCHOLY_WORDS = /\b(sad|cry|crying|tears|alone|lonely|goodbye|broken|hurt|miss|missing|blue|rain|empty|ghost|cold|lost|dark|sorrow|grief)\b|dard|tanha|judaai|alvida|aansu/i;
const MELANCHOLY_GENRES = /emo|sad|slowcore|ambient|blues|ghazal|dream pop|shoegaze|singer-songwriter|acoustic|post-rock|darkwave|lo-fi|lofi/;
const EXPERIMENTAL_GENRES = /experimental|avant|idm|art rock|art pop|math rock|noise|psych|krautrock|free jazz|fusion|glitch|electroacoustic|modern classical|minimal/;

export function pickPersonality(p: TasteProfile, titles: string[]): Personality {
  const famTotal = sum(Object.values(p.families)) || 1;
  const genreTotal = sum(Object.values(p.genres)) || 1;
  const fam = (f: string) => (p.families[f] ?? 0) / famTotal;
  const genreShare = (re: RegExp) => sum(Object.entries(p.genres).filter(([g]) => re.test(g)).map(([, w]) => w)) / genreTotal;
  const titleShare = (re: RegExp) => (titles.length ? titles.filter((t) => re.test(t)).length / titles.length : 0);
  const familyCount = Object.values(p.families).filter((w) => w / famTotal >= 0.05).length;
  const { diversity, exploration, nostalgia, niche } = p.dna;

  const candidates: (Personality & { strength: number })[] = [];
  const add = (strength: number, c: Personality) => strength > 0 && candidates.push({ ...c, strength });

  if (nostalgia !== null && nostalgia >= 55) {
    add(nostalgia / 100, {
      id: "nostalgic-soul",
      name: "The Nostalgic Soul",
      emoji: "📼",
      reason: `${nostalgia}% of your songs came out more than ${NOSTALGIA_YEARS} years ago.`,
    });
  }
  if (niche !== null && niche >= 60) {
    add(niche / 100 + 0.05, {
      id: "underground-explorer",
      name: "The Underground Explorer",
      emoji: "🔦",
      reason: `${niche}% of your artists are ones hardly anyone else here has.`,
    });
  }
  if (diversity >= 70 && familyCount >= 5) {
    add(diversity / 100, {
      id: "genre-hopper",
      name: "The Genre Hopper",
      emoji: "🦘",
      reason: `Your playlists cover ${familyCount} genre families without settling on one.`,
    });
  }
  const indie = fam("indie & alternative");
  const romance = titleShare(ROMANTIC_WORDS) + fam("r&b & soul") * 0.5 + fam("folk & acoustic") * 0.5;
  if (indie >= 0.25 && romance >= 0.12) {
    add(Math.min(1, indie + romance), {
      id: "indie-romantic",
      name: "The Indie Romantic",
      emoji: "💌",
      reason: `Mostly indie and alternative, with love songs all over the place.`,
    });
  }
  const melancholy = genreShare(MELANCHOLY_GENRES) + titleShare(MELANCHOLY_WORDS);
  if (melancholy >= 0.25) {
    add(Math.min(1, melancholy), {
      id: "melancholic-listener",
      name: "The Melancholic Listener",
      emoji: "🌧️",
      reason: "Rainy-window songs: slow, sad and beautiful make up a big part of your playlists.",
    });
  }
  const experimental = genreShare(EXPERIMENTAL_GENRES);
  if (experimental >= 0.12) {
    add(Math.min(1, experimental * 3), {
      id: "experimentalist",
      name: "The Experimentalist",
      emoji: "🧪",
      reason: "Odd time signatures, strange textures and art-school sounds show up a lot.",
    });
  }

  candidates.sort((a, b) => b.strength - a.strength);
  if (candidates[0]) {
    const { strength: _s, ...best } = candidates[0];
    return best;
  }

  // Fallbacks for libraries none of the above describe.
  const top = p.topArtists[0];
  if (top && p.trackCount >= 10 && top.count / p.trackCount >= 0.25) {
    return {
      id: "devoted-fan",
      name: "The Devoted Fan",
      emoji: "🎟️",
      reason: `${top.name} makes up ${Math.round((100 * top.count) / p.trackCount)}% of your playlists.`,
    };
  }
  if (exploration >= 60) {
    return { id: "crate-digger", name: "The Crate Digger", emoji: "🪩", reason: "Lots of artists you only have one or two songs by." };
  }
  const topFamily = p.topFamilies[0];
  if (topFamily) {
    return {
      id: "loyalist",
      name: `The ${titleCase(topFamily.name.split(" & ")[0])} Loyalist`,
      emoji: "📻",
      reason: `${Math.round(topFamily.share * 100)}% of your playlists lean ${topFamily.name}.`,
    };
  }
  return { id: "listener", name: "The Open Book", emoji: "🎧", reason: "Add a few more playlists and your personality will come into focus." };
}

// ---------------------------------------------------------------------------
// Vibe: the short label shown on the Taste poster (kept from v1).
// ---------------------------------------------------------------------------
const VIBES: { label: string; emoji: string; blurb: string; keywords: string[] }[] = [
  { label: "Late-Night Drifter", emoji: "🌙", blurb: "soft, moody, made for headphones", keywords: ["lo-fi", "lofi", "ambient", "chill", "acoustic", "folk", "singer-songwriter", "dream pop", "bedroom", "jazz", "neo soul", "classical", "piano", "sleep"] },
  { label: "High-Voltage", emoji: "⚡", blurb: "loud, fast and built to move", keywords: ["edm", "house", "techno", "dance", "drum and bass", "dubstep", "metal", "punk", "hardcore", "trap", "drill", "hip hop", "grime", "rock"] },
  { label: "Hopeless Romantic", emoji: "💗", blurb: "big feelings and bigger choruses", keywords: ["r&b", "soul", "filmi", "bollywood", "sufi", "ghazal", "romantic", "ballad", "love", "slow"] },
  { label: "Indie Explorer", emoji: "🧭", blurb: "always a step off the beaten path", keywords: ["indie", "alternative", "shoegaze", "post-punk", "art pop", "experimental", "math rock", "garage", "psych"] },
  { label: "Pop Main Character", emoji: "✨", blurb: "hooks first, questions later", keywords: ["pop", "dance pop", "teen pop", "electropop", "synthpop"] },
  { label: "Global Groover", emoji: "🌍", blurb: "a passport full of rhythms", keywords: ["latin", "reggaeton", "afrobeats", "afro", "amapiano", "punjabi", "desi", "k-pop", "j-pop", "reggae", "bhangra", "cumbia", "asian music", "tamil", "telugu"] },
];

export function describeVibe(genres: Record<string, number>, decades: Record<string, number>): Vibe {
  const scores = VIBES.map((v) => ({ v, score: 0 }));
  for (const [genre, w] of Object.entries(genres)) {
    for (const s of scores) {
      if (s.v.keywords.some((k) => genre.includes(k))) s.score += w;
    }
  }
  scores.sort((a, b) => b.score - a.score);

  const decadeTotal = sum(Object.values(decades));
  const topDecade = Object.entries(decades).sort((a, b) => b[1] - a[1])[0];
  const tags: string[] = [];
  const genreEntropy = normalizedEntropy(Object.values(genres));
  if (genreEntropy > 0.8 && Object.keys(genres).length >= 8) tags.push("Eclectic");
  if (topDecade) {
    const [dec, n] = topDecade;
    if (n / decadeTotal > 0.5) tags.push(`${dec} loyalist`);
    if (Number(dec.slice(0, 4)) < 2000) tags.push("Nostalgic");
  }
  if (scores[1]?.score > 0 && scores[1].score >= scores[0].score * 0.7) tags.push(`${scores[1].v.label} streak`);

  if (!scores[0] || scores[0].score === 0) {
    return {
      label: "Genre Agnostic",
      emoji: "🎧",
      description: topDecade ? `Hard to label. Mostly ${topDecade[0]} tracks.` : "Hard to label, in a good way.",
      tags,
    };
  }
  const top = scores[0].v;
  const era = topDecade ? `, mostly from the ${topDecade[0]}` : "";
  return { label: top.label, emoji: top.emoji, description: `${capitalize(top.blurb)}${era}.`, tags };
}

// ---------------------------------------------------------------------------

function spread(m: Record<string, number>, n: number): [string, number][] {
  const total = sum(Object.values(m));
  if (!total) return [];
  return Object.entries(m)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, v]) => [k, round(v / total)]);
}

export function normalizedEntropy(values: number[]) {
  const total = sum(values);
  if (values.length < 2 || total === 0) return 0;
  const h = -values.reduce((acc, v) => (v > 0 ? acc + (v / total) * Math.log(v / total) : acc), 0);
  return h / Math.log(values.length);
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const round = (x: number) => Math.round(x * 1000) / 1000;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const titleCase = (s: string) => s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
