/** Exquisite Corpse: rules shared by server and client (no database access here). */

export const CORPSE_LENGTH = 10;
export const TURN_HOURS = [6, 12, 24, 48, 72] as const;
export type TurnHours = (typeof TURN_HOURS)[number];
export const MAX_FRIENDS = 5;
/** In an open game, nobody may add more than this many songs. */
export const OPEN_MAX_PER_PERSON = 3;
export const EXPLANATION_MIN = 3;
export const EXPLANATION_MAX = 160;

export const CORPSE_MODES = [
  { id: "duo", label: "Two-player", hint: "You and one match or connection, taking turns." },
  { id: "friends", label: "Friends", hint: `Up to ${MAX_FRIENDS} matches or connections, in a fixed order.` },
  { id: "open", label: "Open to everyone", hint: "Anyone on TuneMate can take the next turn." },
] as const;
export type CorpseMode = (typeof CORPSE_MODES)[number]["id"];
export const isCorpseMode = (x: unknown): x is CorpseMode => CORPSE_MODES.some((m) => m.id === x);

export const CONNECTIONS = [
  { id: "artist", label: "Same artist", verb: "shares an artist with" },
  { id: "genre", label: "Same genre", verb: "shares a genre with" },
  { id: "decade", label: "Same decade", verb: "is from the same decade as" },
] as const;
export type ConnectionType = (typeof CONNECTIONS)[number]["id"];
export const isConnectionType = (x: unknown): x is ConnectionType => CONNECTIONS.some((c) => c.id === x);
export const connectionLabel = (id: string | null) => CONNECTIONS.find((c) => c.id === id)?.label ?? "Opening song";

export interface SongFacts {
  title: string;
  artist: string;
  year: number | null;
  /** Normalised keys of every credited artist. */
  artistKeys: string[];
  /** Genre families the song is tagged with. */
  families: string[];
}

const decade = (y: number | null) => (y && y >= 1900 && y <= 2100 ? Math.floor(y / 10) * 10 : null);

/**
 * Checks the claimed link between the previous song and the new one against the music data.
 * Returns a friendly reason when it doesn't hold, or null when it does.
 */
export function checkConnection(prev: SongFacts, next: SongFacts, type: ConnectionType): string | null {
  if (type === "artist") {
    const shared = next.artistKeys.some((k) => k && prev.artistKeys.includes(k));
    return shared ? null : `“${next.title}” doesn't share an artist with “${prev.title}” (${prev.artist}).`;
  }
  if (type === "genre") {
    if (!prev.families.length) return `We don't know the genre of “${prev.title}”, so pick another kind of link.`;
    if (!next.families.length) return `We don't know the genre of “${next.title}”. Try another song or another kind of link.`;
    const shared = next.families.some((f) => prev.families.includes(f));
    return shared ? null : `“${next.title}” isn't filed under the same genre as “${prev.title}” (${prev.families.slice(0, 2).join(", ")}).`;
  }
  const a = decade(prev.year);
  const b = decade(next.year);
  if (a === null) return `We don't know when “${prev.title}” came out, so pick another kind of link.`;
  if (b === null) return `We don't know when “${next.title}” came out. Try another song or another kind of link.`;
  return a === b ? null : `“${next.title}” is from the ${b}s, but “${prev.title}” is from the ${a}s.`;
}

/** Which links are even possible from the previous song (so the form can grey out the rest). */
export function possibleConnections(prev: SongFacts): Record<ConnectionType, boolean> {
  return { artist: prev.artistKeys.length > 0, genre: prev.families.length > 0, decade: decade(prev.year) !== null };
}

export function hoursLeft(deadline: string | null, now = Date.now()): number | null {
  if (!deadline) return null;
  return Math.max(0, (Date.parse(deadline) - now) / 3_600_000);
}

export function formatLeft(deadline: string | null): string {
  const h = hoursLeft(deadline);
  if (h === null) return "";
  if (h < 1 / 60) return "time's up";
  if (h < 1) return `${Math.ceil(h * 60)} min left`;
  if (h < 48) return `${Math.floor(h)}h left`;
  return `${Math.floor(h / 24)} days left`;
}
