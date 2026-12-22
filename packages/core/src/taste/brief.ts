/**
 * A short written read of someone's music taste ("liner notes"), assembled from their taste profile.
 *
 * Rules, not AI: every sentence comes from a fact already in the profile (eras, artists, repeat songs,
 * languages, DNA scores), so nothing is invented and nothing leaves the server. Wording varies between
 * people but is stable for one crate: the same profile always gets the same brief.
 *
 * It's a playful read of the music, never a claim about the person's mind or mood.
 */
import type { TasteProfile } from "./profile";
import { LANGUAGE_MIN_COVERAGE } from "./scoring";

/** Below this many songs there isn't enough to say anything that's actually about the listener. */
export const BRIEF_MIN_TRACKS = 10;

/** Opening line per personality. Deliberately different from the personality's one-line reason, shown beside it. */
const OPENERS: Record<string, string[]> = {
  "nostalgic-soul": ["You listen like someone with a long memory, not a feed.", "Your library keeps one foot firmly in the past."],
  "underground-explorer": ["You find music before it finds anyone else.", "Your library reads like a list of tips from the friend who always knows first."],
  "genre-hopper": ["You refuse to be filed under one name.", "Your library changes its mind every few songs, and it's better for it."],
  "indie-romantic": ["Guitars, big feelings and the occasional slow dance.", "Your library is mostly indie, and mostly about the heart."],
  "melancholic-listener": ["You like your songs slow, a little sad and very beautiful.", "Your library is made for long walks and rainy windows."],
  experimentalist: ["You go looking for the strange stuff on purpose.", "Your library has little patience for the obvious."],
  "devoted-fan": ["Some people have favourites. You have a whole shelf.", "When you love an artist, you go all in."],
  "crate-digger": ["You dig: one song here, one song there, always something new.", "Your library is wide rather than deep."],
  loyalist: ["You know your sound and you stay with it.", "Your library knows exactly what it likes."],
};

export function writeBrief(p: TasteProfile | null | undefined): string | null {
  if (!p || p.version !== 2 || p.trackCount < BRIEF_MIN_TRACKS) return null;
  const opener = OPENERS[p.personality.id];
  if (!opener) return null; // "The Open Book": not enough shape yet to describe.

  // A stable seed per crate, so wording varies between people but not between visits.
  const seed = hash(`${p.topArtists[0]?.key ?? ""}|${p.trackCount}|${p.artistCount}`);
  const pick = <T>(options: T[], slot: number): T => options[(seed + slot * 7) % options.length];

  const middle = [eraLine(p, pick), artistLine(p, pick), repeatLine(p, pick), languageLine(p), habitLine(p, pick)].filter(
    (s): s is string => !!s,
  );
  const closer = closerLine(p, pick);
  return [pick(opener, 0), ...middle.slice(0, 3), closer].filter(Boolean).join(" ");
}

type Pick = <T>(options: T[], slot: number) => T;

function eraLine(p: TasteProfile, pick: Pick): string | null {
  const eras = p.decadeSpread.filter((d) => d.share >= 0.1);
  if (!eras.length) return null;
  const top = [...p.decadeSpread].sort((a, b) => b.share - a.share)[0];
  if (top.share >= 0.5) {
    return pick(
      [`More than half of it comes from the ${top.decade}.`, `The ${top.decade} carry real weight here: ${pct(top.share)} of your songs.`],
      1,
    );
  }
  if (eras.length >= 4) {
    return `You move between the ${eras[0].decade} and the ${eras[eras.length - 1].decade} without blinking.`;
  }
  return `The ${top.decade} lead, but no single era owns you.`;
}

function artistLine(p: TasteProfile, pick: Pick): string | null {
  const [a, b] = p.topArtists;
  if (!a) return null;
  const share = a.count / p.trackCount;
  if (share >= 0.2) {
    return pick([`${a.name} isn't a favourite so much as a fixture.`, `${a.name} turns up more than anyone else, by a distance.`], 2);
  }
  // Only call them favourites when they really recur: one song each says nothing.
  if (b && b.count >= 2) {
    return pick(
      [`${a.name} and ${b.name} lead the way, with ${p.artistCount} artists in all.`, `${a.name} and ${b.name} are the names you keep coming back to.`],
      2,
    );
  }
  return null;
}

function repeatLine(p: TasteProfile, pick: Pick): string | null {
  const t = p.repeatTracks[0];
  if (!t || (t.appearances ?? 1) < 2) return null;
  const title = shortTitle(t.name);
  if (!title) return null;
  return pick(
    [`“${title}” turns up in ${t.appearances} of your playlists, which says plenty.`, `“${title}” has made it onto ${t.appearances} playlists. That's love.`],
    3,
  );
}

function languageLine(p: TasteProfile): string | null {
  // Needs a handful of songs we could actually place, not one or two.
  if (p.languageCoverage < LANGUAGE_MIN_COVERAGE || p.languageCoverage * p.trackCount < 6 || !p.languageSpread.length) return null;
  const [first, second] = p.languageSpread;
  if (first.share >= 0.8 || !second || second.share < 0.15) return `Mostly sung in ${first.language}.`;
  return `${first.language} and ${second.language} sit side by side.`;
}

function habitLine(p: TasteProfile, pick: Pick): string | null {
  const { niche, exploration, diversity } = p.dna;
  if (niche !== null && niche >= 60 && p.personality.id !== "underground-explorer") {
    return "Few people here share your artists, so a match with you means something.";
  }
  if (exploration >= 60 && p.personality.id !== "crate-digger") {
    return pick(["Plenty of artists you have just one song by: you're always trying something.", "You sample widely and rarely settle."], 4);
  }
  if (diversity <= 30 && p.personality.id !== "loyalist") return "You know what you like and you don't apologise for it.";
  return null;
}

function closerLine(p: TasteProfile, pick: Pick): string {
  const top = [...p.decadeSpread].sort((a, b) => b.share - a.share)[0];
  const year = top ? `${top.decade.slice(0, 3)}${pick(["2", "4", "7"], 5)}` : null;
  if (year && Number(year) < 2015) return `Play your people something from ${year} and see who sings along.`;
  return pick(["Send someone your favourite deep cut and see what comes back.", "Your next match is probably one shared song away."], 6);
}

/** Drop "(Official Video)", "[Remastered]", "- Live" and similar; skip titles that stay too long to quote. */
function shortTitle(name: string): string | null {
  const t = name
    .replace(/\s*[([][^)\]]*[)\]]/g, "")
    .replace(/\s+-\s+.*$/, "")
    .trim();
  return t && t.length <= 40 ? t : null;
}

const pct = (share: number) => `${Math.round(share * 100)}%`;

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
