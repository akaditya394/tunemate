/** TuneMate Weekly: date and ranking rules (pure, no database). Weeks run Monday to Sunday, UTC. */

const DAY = 86_400_000;

/** Monday (UTC) of the week containing `d`, as YYYY-MM-DD. */
export function weekStartOf(d: Date): string {
  const utc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const dow = (new Date(utc).getUTCDay() + 6) % 7; // Monday = 0
  return new Date(utc - dow * DAY).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

/** The most recent week that has fully ended: the one an issue published "this Monday" covers. */
export function lastCompleteWeek(now = new Date()): { start: string; end: string } {
  const start = addDays(weekStartOf(now), -7);
  return { start, end: addDays(start, 7) };
}

/** "1–7 Dec 2026" (end is exclusive, so the last day shown is end − 1). */
export function formatWeek(start: string, end: string): string {
  const a = new Date(`${start}T00:00:00Z`);
  const b = new Date(Date.parse(`${end}T00:00:00Z`) - DAY);
  const m = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  const sameMonth = a.getUTCMonth() === b.getUTCMonth();
  return `${a.getUTCDate()}${sameMonth ? "" : ` ${m(a)}`}–${b.getUTCDate()} ${m(b)} ${b.getUTCFullYear()}`;
}

/** 1 when a take splits the room 50/50, 0 when everyone agrees (or disagrees). */
export function divisiveness(agree: number, disagree: number): number {
  const total = agree + disagree;
  return total ? 1 - Math.abs(agree - disagree) / total : 0;
}

export const MIN_TAKE_VOTES = 3;

/** The most divisive take: closest to a 50/50 split among those with enough votes; more votes break ties. */
export function mostDivisive<T extends { agree_count: number; disagree_count: number }>(takes: T[], minVotes = MIN_TAKE_VOTES): T | null {
  const eligible = takes.filter((t) => t.agree_count + t.disagree_count >= minVotes);
  eligible.sort(
    (a, b) =>
      divisiveness(b.agree_count, b.disagree_count) - divisiveness(a.agree_count, a.disagree_count) ||
      b.agree_count + b.disagree_count - (a.agree_count + a.disagree_count),
  );
  return eligible[0] ?? null;
}

export const agreePercent = (agree: number, disagree: number) => (agree + disagree ? Math.round((100 * agree) / (agree + disagree)) : 0);

export interface WeeklyStats {
  songsShared: number;
  mixtapesCreated: number;
  newDiscoveries: number;
  activeContributors: number;
  topGenres: { name: string; count: number }[];
}
export const EMPTY_STATS: WeeklyStats = { songsShared: 0, mixtapesCreated: 0, newDiscoveries: 0, activeContributors: 0, topGenres: [] };

export type WeeklySection = "song_of_week" | "divisive_take" | "underground" | "mixtapes" | "challenge" | "corpse" | "desk_pick";
