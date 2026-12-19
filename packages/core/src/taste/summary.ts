/** Small views of a taste profile used by several screens on both platforms. */
import type { TasteProfile } from "./profile";
import type { ArtItem, MemberDna } from "../api/people";

/** A listener's own sleeves: songs they keep coming back to first (most playlists), with artwork. */
export function sleeveArt(profile: TasteProfile | null | undefined, max = 9): ArtItem[] {
  if (!profile?.tracks) return [];
  return Object.entries(profile.tracks)
    .filter(([, t]) => t.art)
    .sort((a, b) => (b[1].appearances ?? 1) - (a[1].appearances ?? 1))
    .slice(0, max)
    .map(([key, t]) => ({ url: t.art!, seed: key, alt: `${t.name} by ${t.artist}` }));
}

/** "🦘 The Genre Hopper" for a v2 profile, else null. */
export function personalityLabel(profile: TasteProfile | null | undefined): string | null {
  return profile?.version === 2 ? `${profile.personality.emoji} ${profile.personality.name}` : null;
}

/**
 * What a member profile shows of someone's public DNA, and nothing more: the full profile stays on the
 * server. Null when they have no analysed public playlists.
 */
export function memberDna(dna: TasteProfile | null | undefined): MemberDna | null {
  if (!dna || dna.version !== 2 || dna.trackCount <= 0) return null;
  const repeats = dna.repeatTracks.length > 0;
  const favourites = (repeats ? dna.repeatTracks : Object.entries(dna.tracks).map(([key, t]) => ({ key, ...t }))).slice(0, 5);
  return {
    personality: dna.personality,
    topArtists: dna.topArtists.slice(0, 6).map((a) => ({ key: a.key, name: a.name })),
    topFamilies: dna.topFamilies.slice(0, 6),
    scores: { diversity: dna.dna.diversity, exploration: dna.dna.exploration, nostalgia: dna.dna.nostalgia },
    favouriteTracks: favourites.map((t) => ({ key: t.key, name: t.name, artist: t.artist, art: t.art })),
    favouritesAreRepeats: repeats,
    shelfArt: sleeveArt(dna),
  };
}

/** One line on what a match score means, under the score ring. */
export function scoreLabel(score: number): string {
  if (score >= 85) return "Basically the same headphones";
  if (score >= 70) return "Would trust them with the aux";
  if (score >= 55) return "Solid mixtape material";
  if (score >= 40) return "A few crossover hits";
  return "Different stations, same radio";
}

/** Shown wherever we show scores or taste results. YouTube only allows derived metrics that are clearly labelled as ours. */
export const TUNEMATE_SCORE_NOTE = "Scores and taste results are worked out by TuneMate. They don't come from YouTube.";
