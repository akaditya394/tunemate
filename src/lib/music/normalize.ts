/**
 * Helpers that make the same artist / track / genre comparable across platforms.
 * Pure functions, unit-tested in normalize.test.ts.
 */

export function nameKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/^the\s+/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ") // keep letters/digits from any script
    .trim()
    .replace(/\s+/g, " ");
}

/** Words inside brackets / after a dash that mark a *version* of a song rather than a different song. */
const VERSION_WORDS =
  "remaster|remastered|deluxe|live|version|edit|mix|remix|feat\\.?|ft\\.?|featuring|with|from|official|audio|video|lyric|lyrics|visuali[sz]er|explicit|clean|mono|stereo|single|album|bonus|acoustic|unplugged|anniversary|expanded|edition|hd|4k|\\d{4}";

const BRACKETED_VERSION = new RegExp(`\\s*[(\\[][^)\\]]*\\b(${VERSION_WORDS})\\b[^)\\]]*[)\\]]`, "gi");
const DASH_VERSION = new RegExp(`\\s+[-–—]\\s+[^-–—]*\\b(remaster|remastered|live|version|edit|mix|remix|mono|stereo|single|acoustic|from)\\b.*$`, "i");

/** Strip "(Remastered 2011)", "- Live", "feat. X", "[Official Video]" etc. so versions of a song collapse together. */
export function trackTitleKey(title: string): string {
  const stripped = title
    .replace(BRACKETED_VERSION, "")
    .replace(DASH_VERSION, "")
    .replace(/\s+(feat\.?|ft\.?|featuring)\s+.*$/i, "")
    .trim();
  // Never strip a title down to nothing (e.g. a song literally called "(Live)").
  return nameKey(stripped) || nameKey(title);
}

/** Clean an artist credit from any platform: "Artist - Topic", "ArtistVEVO", "Artist (Official)". */
export function cleanArtistName(name: string): string {
  return name
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/VEVO$/i, "")
    .replace(/\s*[([]official[^)\]]*[)\]]\s*$/i, "")
    .replace(/\s+official$/i, "")
    .trim();
}

/** Primary artist of a credit like "A feat. B" or "A ft. B" (never splits "Simon & Garfunkel"). */
export function primaryArtist(credit: string): string {
  return credit.split(/\s+(?:feat\.?|ft\.?|featuring|with)\s+/i)[0].trim();
}

export function artistKey(name: string): string {
  return nameKey(primaryArtist(cleanArtistName(name)));
}

/**
 * Platform-independent key for a track: normalised title + primary artist.
 * ISRCs are stored, but are deliberately NOT the key: YouTube never provides them,
 * so an ISRC key would stop Apple Music and YouTube copies of a song from matching.
 */
export function canonicalTrackKey(title: string, mainArtist: string): string {
  return `t:${trackTitleKey(title)}|${artistKey(mainArtist)}`;
}

/** @deprecated kept for old callers; same as canonicalTrackKey (the ISRC argument is ignored). */
export function trackKey(title: string, mainArtist: string, _isrc?: string | null): string {
  return canonicalTrackKey(title, mainArtist);
}

/** YouTube auto-generated channels are named "Artist - Topic". */
export function cleanYouTubeChannel(name: string): string {
  return cleanArtistName(name);
}

// ---------------------------------------------------------------------------
// Genres
// ---------------------------------------------------------------------------

/** Generic labels platforms attach to everything; they carry no taste signal. */
const GENERIC_GENRES = new Set(["music", "musique", "musik", "vocal", "soundtrack music", "unknown"]);

export function normalizeGenre(g: string): string {
  return g
    .trim()
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ");
}

/** Split combined platform genres ("Hip-Hop/Rap", "R&B/Soul") and drop generic ones. */
export function expandGenre(g: string): string[] {
  const n = normalizeGenre(g);
  if (!n || GENERIC_GENRES.has(n)) return [];
  const parts = n.split("/").map((p) => p.trim()).filter(Boolean);
  const out = new Set<string>();
  for (const p of parts) {
    const fixed = p === "hip-hop" || p === "rap" ? "hip hop" : p === "r&b" ? "r&b" : p;
    if (!GENERIC_GENRES.has(fixed)) out.add(fixed);
  }
  return [...out];
}

/**
 * Genre families: a shared, coarse vocabulary so Apple Music's fine genres and
 * YouTube's topic categories can be compared. First matching rule wins.
 */
export const GENRE_FAMILIES: { family: string; match: RegExp }[] = [
  { family: "metal", match: /metal|metalcore|deathcore|djent|thrash|doom/ },
  { family: "k-pop & asian pop", match: /k-pop|kpop|j-pop|jpop|c-pop|mandopop|cantopop|j-rock|anime|city pop|korean|japanese/ },
  { family: "indian", match: /bollywood|filmi|indian|hindi|punjabi|bhangra|desi|tamil|telugu|kannada|malayalam|marathi|bengali|sufi|ghazal|qawwali|carnatic|hindustani|devotional/ },
  { family: "latin", match: /latin|reggaeton|salsa|bachata|cumbia|regional mexican|corrido|banda|mpb|bossa|samba|tango|urbano/ },
  { family: "reggae & afro", match: /reggae|dancehall|dub\b|afro|amapiano|highlife|soca|ska/ },
  { family: "hip hop", match: /hip hop|hip-hop|rap|trap|drill|grime|boom bap/ },
  { family: "r&b & soul", match: /r&b|rnb|soul|funk|motown|neo soul|gospel/ },
  { family: "electronic", match: /electronic|electronica|edm|house|techno|trance|dubstep|drum and bass|dnb|garage|dance|synthwave|idm|breakbeat|lo-fi|lofi|chillwave|ambient|downtempo/ },
  { family: "jazz", match: /jazz|swing|bebop|big band|fusion/ },
  { family: "blues", match: /blues/ },
  { family: "classical", match: /classical|orchestral|opera|baroque|symphon|chamber|piano|instrumental|score|film score|soundtrack/ },
  { family: "country", match: /country|americana|bluegrass/ },
  { family: "folk & acoustic", match: /folk|acoustic|singer-songwriter|singer songwriter/ },
  { family: "indie & alternative", match: /indie|alternative|alt-|shoegaze|post-punk|new wave|emo|grunge|dream pop|art pop|experimental|math rock|psych|lo fi/ },
  { family: "punk", match: /punk|hardcore/ },
  { family: "rock", match: /rock/ },
  { family: "pop", match: /pop|teen|adult contemporary|easy listening|cabaret|christian/ },
  // YouTube's "Music of Asia" topic covers everything from Bollywood to K-pop, so it gets a neutral family.
  { family: "asian music", match: /asian music|music of asia/ },
];

export function genreFamily(genre: string): string | null {
  const g = normalizeGenre(genre);
  if (!g || GENERIC_GENRES.has(g)) return null;
  return GENRE_FAMILIES.find((f) => f.match.test(g))?.family ?? null;
}

// ---------------------------------------------------------------------------
// Languages (best guess only, labelled as such in the UI)
// ---------------------------------------------------------------------------

const SCRIPT_LANGUAGES: { language: string; match: RegExp }[] = [
  { language: "Hindi", match: /\p{Script=Devanagari}/u },
  { language: "Punjabi", match: /\p{Script=Gurmukhi}/u },
  { language: "Bengali", match: /\p{Script=Bengali}/u },
  { language: "Tamil", match: /\p{Script=Tamil}/u },
  { language: "Telugu", match: /\p{Script=Telugu}/u },
  { language: "Kannada", match: /\p{Script=Kannada}/u },
  { language: "Malayalam", match: /\p{Script=Malayalam}/u },
  { language: "Gujarati", match: /\p{Script=Gujarati}/u },
  { language: "Korean", match: /\p{Script=Hangul}/u },
  { language: "Japanese", match: /[\p{Script=Hiragana}\p{Script=Katakana}]/u },
  { language: "Chinese", match: /\p{Script=Han}/u },
  { language: "Arabic", match: /\p{Script=Arabic}/u },
  { language: "Hebrew", match: /\p{Script=Hebrew}/u },
  { language: "Greek", match: /\p{Script=Greek}/u },
  { language: "Russian", match: /\p{Script=Cyrillic}/u },
  { language: "Thai", match: /\p{Script=Thai}/u },
];

const GENRE_LANGUAGES: { language: string; match: RegExp }[] = [
  { language: "Hindi", match: /bollywood|filmi|hindi|ghazal|indian pop/ },
  { language: "Punjabi", match: /punjabi|bhangra/ },
  { language: "Tamil", match: /tamil|kollywood/ },
  { language: "Telugu", match: /telugu|tollywood/ },
  { language: "Korean", match: /k-pop|kpop|korean/ },
  { language: "Japanese", match: /j-pop|jpop|j-rock|anime|japanese/ },
  // Not plain "latin": YouTube's broad "Music of Latin America" topic lands on plenty of English pop.
  { language: "Spanish", match: /reggaeton|salsa|bachata|cumbia|regional mexican|urbano|flamenco|latin urban|latin pop/ },
  { language: "Portuguese", match: /mpb|bossa|samba|sertanejo|brazil/ },
  { language: "French", match: /french|chanson/ },
];

/**
 * Distinctive words of romanised Hindi/Urdu and Punjabi song titles ("Tum Hi Ho", "Dil Diyan Gallan").
 * Short words that are also English ("ho", "kar", "main") are left out on purpose.
 */
const ROMANISED: { language: string; words: Set<string>; min: number }[] = [
  {
    language: "Punjabi",
    words: new Set(["kudi", "munda", "soniye", "sohneya", "gallan", "diyan", "tenu", "mainu", "kithe", "jatt", "yaarian", "ranjha", "heeriye", "akhiyan", "nachna", "tu", "ve"]),
    min: 2,
  },
  {
    language: "Hindi",
    words: new Set([
      "dil", "tum", "tere", "mere", "tera", "mera", "hai", "hain", "mein", "ishq", "pyaar", "pyar", "yaara", "yaariyan",
      "jaana", "saath", "kya", "nahi", "raat", "aankhein", "ankhon", "sapna", "sapne", "dard", "zindagi", "duniya", "sajna",
      "sajan", "mahi", "chaand", "khuda", "rabba", "jaan", "kabhi", "teri", "meri", "humko", "tujhe", "mujhe", "tumse",
      "hum", "hoon", "bhi", "pehli", "baarish", "mohabbat", "aashiqui", "tujh", "phir", "kahin", "agar", "ilahi", "kesariya",
    ]),
    min: 2,
  },
];

function romanisedLanguage(title: string): string | null {
  const tokens = nameKey(title).split(" ");
  for (const r of ROMANISED) {
    const hits = tokens.filter((w) => r.words.has(w)).length;
    if (hits >= r.min || (hits === 1 && tokens.length <= 3)) return r.language;
  }
  return null;
}

/**
 * Best-guess language of a track from its title script, romanised Hindi/Punjabi words,
 * and genres. Returns null when there's no evidence (Latin-script titles without telling
 * words or genres are NOT assumed to be English).
 */
export function guessLanguage(title: string, genres: string[]): string | null {
  for (const s of SCRIPT_LANGUAGES) {
    // Han characters also appear in Japanese titles; kana check runs first.
    if (s.match.test(title)) return s.language;
  }
  const romanised = romanisedLanguage(title);
  if (romanised) return romanised;
  for (const g of genres.map(normalizeGenre)) {
    for (const l of GENRE_LANGUAGES) if (l.match.test(g)) return l.language;
  }
  return null;
}

export function decadeOf(year: number | null | undefined): string | null {
  if (!year || year < 1900 || year > 2100) return null;
  return `${Math.floor(year / 10) * 10}s`;
}
