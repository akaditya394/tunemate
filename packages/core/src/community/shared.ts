/** Constants and types shared by community pages, actions and client components. */

export const REACTIONS = [
  { emoji: "🔥", label: "Banger" },
  { emoji: "💜", label: "Love it" },
  { emoji: "😭", label: "In my feelings" },
  { emoji: "🕺", label: "Can't sit still" },
  { emoji: "🤯", label: "Mind blown" },
] as const;
export type Reaction = (typeof REACTIONS)[number]["emoji"];
export const isReaction = (x: unknown): x is Reaction => REACTIONS.some((r) => r.emoji === x);

export const MIXTAPE_THEMES = [
  { id: "reminds_me_of_you", label: "Songs that remind me of you", emoji: "💌", bg: "bg-riso-pink", fg: "text-vinyl" },
  { id: "two_am", label: "My 2 AM playlist", emoji: "🌙", bg: "bg-riso-blue", fg: "text-cream" },
  { id: "define_me", label: "Songs that define me", emoji: "🪞", bg: "bg-riso-yellow", fg: "text-vinyl" },
  { id: "underrated", label: "Underrated gems", emoji: "💎", bg: "bg-riso-green", fg: "text-cream" },
  { id: "long_drive", label: "Songs for a long drive", emoji: "🛣️", bg: "bg-riso-red", fg: "text-cream" },
  { id: "life_movie", label: "If my life were a movie", emoji: "🎬", bg: "bg-riso-yellow", fg: "text-vinyl" },
] as const;
export type MixtapeTheme = (typeof MIXTAPE_THEMES)[number]["id"];
export const themeOf = (id: string) => MIXTAPE_THEMES.find((t) => t.id === id) ?? MIXTAPE_THEMES[0];

export const MIXTAPE_MIN = 5;
export const MIXTAPE_MAX = 10;
export const CHALLENGE_SONGS = 5;

export const REPORT_REASONS = [
  { id: "spam", label: "Spam" },
  { id: "harassment", label: "Harassment or hate" },
  { id: "inappropriate", label: "Inappropriate" },
  { id: "other", label: "Something else" },
] as const;
export type ReportTarget = "hot_take" | "hot_take_comment" | "song_of_day" | "challenge_submission" | "submission_comment";

/** A song as shared in the community: a snapshot, so it survives the track being removed later. */
export interface SongSnap {
  track_id: string | null;
  title: string;
  artist: string;
  art_url: string | null;
  url: string | null;
}

/** A song from the member's own library, as the picker returns it. */
export interface LibrarySong {
  track_id: string;
  title: string;
  artist: string;
  art_url: string | null;
  url: string | null;
}

export interface Author {
  id: string;
  display_name: string;
  avatar_url: string | null;
  /** Whether the viewer may open this member's profile page. */
  linkable: boolean;
}

/** Song of the Day runs on UTC days so everyone shares the same "today". */
export function utcDay(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function countBy<T extends string>(rows: { emoji: T }[] | null | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  rows?.forEach((r) => (out[r.emoji] = (out[r.emoji] ?? 0) + 1));
  return out;
}
