/**
 * API v1 contracts for the community: the hub, Song of the Day, Hot Takes and the 5-song Challenge.
 * Shared by the Next.js pages/routes and the Android app. Rows keep their database column names.
 */
import type { Author, LibrarySong, ReportTarget, SongSnap } from "../community/shared";
import type { BinCategory } from "../bins/classify";
import type { ConnectionType, CorpseMode } from "../corpse/shared";
import type { WeeklySection, WeeklyStats } from "../weekly/shared";

export type { Author, LibrarySong, ReportTarget, SongSnap };

/** Generic outcome for community writes. */
export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** People behind the posts in a response, by id. Only id, name, avatar and whether a profile is linkable. */
export type Authors = Record<string, Author>;

/** The author for an id, or an anonymous stand-in when they're no longer visible. */
export function authorOf(authors: Authors, id: string): Author {
  return authors[id] ?? { id, display_name: "A listener", avatar_url: null, linkable: false };
}

export const toAuthors = (m: Map<string, Author>): Authors => Object.fromEntries(m);

// ---------------------------------------------------------------- Hub

/** GET /api/v1/community */
export interface CommunityHub {
  weekly: { issue_no: number; week_start: string } | null;
  mixtapes: { total: number; unseen: number };
  songOfDay: { sharedToday: boolean; songs: { id: string; title: string; artist: string; art_url: string | null }[] };
  challenge: { id: string; title: string; ends_at: string; entries: number } | null;
  latestTake: { id: string; body: string; votes: number } | null;
  takeCount: number;
  binCount: number;
  corpseTurns: number;
  /** Songs at least two discoverable members have in visible playlists, never saying who. Only the API sends it. */
  goingRound?: { title: string; artist: string; art: string }[];
  /** Present only for admins. */
  openReports: number | null;
}

// ---------------------------------------------------------------- Song of the Day

export type SotdReply = SongSnap & { id: string; user_id: string; note: string | null; created_at: string };
export type SotdPost = SongSnap & {
  id: string;
  user_id: string;
  day: string;
  note: string | null;
  created_at: string;
  sotd_reactions: { user_id: string; emoji: string }[];
  /** Oldest first. */
  sotd_replies: SotdReply[];
};

/** GET /api/v1/community/today?day=YYYY-MM-DD */
export interface SongsOfDay {
  day: string;
  today: string;
  sharedToday: boolean;
  /** The last 14 days with posts (today always included), newest first: [day, count]. */
  days: [string, number][];
  posts: SotdPost[];
  authors: Authors;
}

export function parseDay(raw: unknown, today: string): string {
  return typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) && raw <= today ? raw : today;
}

// ---------------------------------------------------------------- Hot takes

export interface Take {
  id: string;
  user_id: string;
  body: string;
  agree_count: number;
  disagree_count: number;
  comment_count: number;
  hidden: boolean;
  created_at: string;
}

export interface TakeComment {
  id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  hidden: boolean;
  created_at: string;
}

export type TakeSort = "latest" | "popular";

/** Engagement with a gentle age penalty, so last month's pile-on doesn't sit on top forever. */
export function takeHeat(t: Take, now = Date.now()): number {
  const hours = (now - Date.parse(t.created_at)) / 3600_000;
  return (t.agree_count + t.disagree_count + 2 * t.comment_count + 1) / Math.pow(hours + 2, 0.8);
}

/** GET /api/v1/community/takes?sort= */
export interface Takes {
  sort: TakeSort;
  takes: Take[];
  /** take id → true (agree) / false (disagree); absent when not voted. */
  myVotes: Record<string, boolean>;
  authors: Authors;
}

/** GET /api/v1/community/takes/:id */
export interface TakeThread {
  take: Take;
  /** Oldest first; replies have parent_id (one level deep). */
  comments: TakeComment[];
  myVote: boolean | null;
  authors: Authors;
}

export const TAKE_MIN = 8;
export const TAKE_MAX = 280;

// ---------------------------------------------------------------- 5-song challenge

export interface ChallengeSummary {
  id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  entries: number;
}

/** GET /api/v1/community/challenges */
export interface Challenges {
  active: ChallengeSummary[];
  /** Admins see every upcoming prompt; everyone else only learns when the next one opens (title withheld). */
  upcoming: (Omit<ChallengeSummary, "title" | "description"> & { title: string | null; description: string | null })[];
  past: ChallengeSummary[];
  entered: string[];
  /** Entries in challenges that have opened. */
  entriesAllTime: number;
  isAdmin: boolean;
}

export type ChallengeEntry = SongSnap & { position: number; note: string | null };
export interface Submission {
  id: string;
  user_id: string;
  created_at: string;
  /** In position order. */
  challenge_tracks: ChallengeEntry[];
  submission_reactions: { user_id: string; emoji: string }[];
  /** Oldest first. */
  submission_comments: { id: string; user_id: string; body: string; created_at: string }[];
}

export interface ChallengeStats {
  entries: number;
  reactions: number;
  /** Shown only when picked by more than one list. */
  topArtist: { name: string; lists: number } | null;
  topSong: { title: string; artist: string; times: number } | null;
}

/** Participation statistics, all from real entries. */
export function challengeStats(subs: Submission[]): ChallengeStats {
  const artistTally = new Map<string, number>();
  subs.forEach((s) => new Set(s.challenge_tracks.map((t) => t.artist)).forEach((a) => artistTally.set(a, (artistTally.get(a) ?? 0) + 1)));
  const songTally = new Map<string, { n: number; t: ChallengeEntry }>();
  subs.forEach((s) =>
    s.challenge_tracks.forEach((t) => {
      const k = `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`;
      songTally.set(k, { n: (songTally.get(k)?.n ?? 0) + 1, t });
    }),
  );
  const topArtist = [...artistTally.entries()].sort((a, b) => b[1] - a[1])[0];
  const topSong = [...songTally.values()].sort((a, b) => b.n - a.n)[0];
  return {
    entries: subs.length,
    reactions: subs.reduce((n, s) => n + s.submission_reactions.length, 0),
    topArtist: topArtist && topArtist[1] > 1 ? { name: topArtist[0], lists: topArtist[1] } : null,
    topSong: topSong && topSong.n > 1 ? { title: topSong.t.title, artist: topSong.t.artist, times: topSong.n } : null,
  };
}

/** GET /api/v1/community/challenges/:id (404 for upcoming prompts: they stay a surprise). */
export interface ChallengeDetail {
  challenge: Omit<ChallengeSummary, "entries">;
  open: boolean;
  mine: Submission | null;
  others: Submission[];
  stats: ChallengeStats;
  authors: Authors;
}

// ---------------------------------------------------------------- Mixtapes

export type TapeCover = { position: number; art_url: string | null; title: string; artist: string };

export interface ReceivedTape {
  id: string;
  title: string;
  theme: string;
  creator_id: string;
  /** In position order. */
  covers: TapeCover[];
  sent_at: string;
  seen_at: string | null;
  saved: boolean;
  replied: boolean;
}

export interface SentTape {
  id: string;
  title: string;
  theme: string;
  created_at: string;
  covers: TapeCover[];
  recipients: { recipient_id: string; seen_at: string | null; replied: boolean }[];
}

/** GET /api/v1/community/mixtapes */
export interface Mixtapes {
  received: ReceivedTape[];
  sent: SentTape[];
  unseen: number;
  authors: Authors;
}

export type TapeTrack = SongSnap & { position: number };

export interface TapeRecipient {
  recipient_id: string;
  sent_at: string;
  seen_at: string | null;
  saved: boolean;
  response: string | null;
  responded_at: string | null;
}

/** GET /api/v1/community/mixtapes/:id (opening it as a recipient marks it played). */
export interface MixtapeDetail {
  tape: { id: string; creator_id: string; title: string; description: string | null; theme: string; created_at: string };
  /** In position order. */
  tracks: TapeTrack[];
  recipients: TapeRecipient[];
  reactions: { position: number; user_id: string; emoji: string }[];
  isCreator: boolean;
  /** The viewer's own recipient row, when the tape was sent to them. */
  mine: TapeRecipient | null;
  authors: Authors;
}

/** Someone you can send things to (mixtapes, game invites): a match or an accepted connection. */
export interface Sendable {
  id: string;
  display_name: string;
  avatar_url: string | null;
  score: number | null;
  connected: boolean;
}

/** POST /api/v1/community/mixtapes */
export interface CreateMixtapeInput {
  title: string;
  description?: string;
  theme: string;
  trackIds: string[];
  recipientIds: string[];
}

// ---------------------------------------------------------------- Dusty bins

export interface BinTrack {
  track_key: string;
  track_id: string | null;
  title: string;
  artist: string;
  art_url: string | null;
  url: string | null;
  release_year: number | null;
  decade: string | null;
  genre: string | null;
  language: string | null;
  owner_count: number;
  category: BinCategory;
  reason: string;
  score: number;
}

export interface BinFilters {
  category: BinCategory | null;
  genre: string | null;
  decade: string | null;
  language: string | null;
  artist: string | null;
  rarity: 1 | 2 | null;
}

/** Query-string names for the filters (?bin=&genre=&decade=&lang=&artist=&rarity=), same on web and app. */
export const BIN_FILTER_PARAMS: Record<keyof BinFilters, string> = { category: "bin", genre: "genre", decade: "decade", language: "lang", artist: "artist", rarity: "rarity" };

/** GET /api/v1/community/bins?bin=&genre=&decade=&lang=&artist=&rarity= */
export interface BinDig {
  filters: BinFilters;
  tracks: BinTrack[];
  facets: {
    categories: Partial<Record<BinCategory, number>>;
    genres: [string, number][];
    decades: [string, number][];
    languages: [string, number][];
  };
  /** How many rare songs match, before the daily selection. */
  total: number;
  poolUsers: number;
  /** True when restocking failed and the last batch is shown. */
  stale: boolean;
}

export type BinMark = "saved" | "interesting" | "skipped";

/** GET /api/v1/community/bins/kept */
export interface BinKept {
  songs: { track_key: string; title: string; artist: string; art_url: string | null; url: string | null; saved: boolean; interesting: boolean; acted_at: string }[];
}

// ---------------------------------------------------------------- Exquisite corpse

export interface CorpseGame {
  id: string;
  creator_id: string;
  theme: string | null;
  mode: CorpseMode;
  status: "active" | "complete" | "cancelled" | "stalled";
  turn_hours: number;
  turns_taken: number;
  current_user_id: string | null;
  turn_deadline: string | null;
  missed_in_row: number;
  last_missed_by: string | null;
  created_at: string;
  completed_at: string | null;
  ended_at: string | null;
}

export interface CorpseTurn extends SongSnap {
  position: number;
  user_id: string | null;
  release_year: number | null;
  genres: string[];
  artist_key: string | null;
  connection: ConnectionType | null;
  explanation: string | null;
  created_at: string;
}

/** GET /api/v1/community/corpse */
export interface CorpseGames {
  yourTurn: CorpseGame[];
  waiting: CorpseGame[];
  /** Open games you're not in, without anyone you've blocked or who blocked you. */
  joinable: CorpseGame[];
  revealed: CorpseGame[];
  ended: CorpseGame[];
  /** Whoever currently holds a turn. */
  authors: Authors;
}

/**
 * GET /api/v1/community/corpse/:id. Turns follow the folding rule: until the reveal you get only your own
 * turns, plus `prev` (the one song before yours) while it's your turn.
 */
export interface CorpseGameDetail {
  game: CorpseGame;
  seats: { user_id: string; seat: number }[];
  /** Your own turns while in play; the whole chain once complete. */
  turns: CorpseTurn[];
  isPlayer: boolean;
  myTurn: boolean;
  prev: CorpseTurn | null;
  /** Ways your song may connect to `prev` (checked again on the server when you play). */
  possible: Record<ConnectionType, boolean> | null;
  /** Open games: whether you can take the next turn, and why not when you can't. */
  canClaim: boolean;
  lastWasMe: boolean;
  contributors: number;
  authors: Authors;
}

/** POST /api/v1/community/corpse */
export interface CreateCorpseInput {
  theme?: string;
  mode: CorpseMode;
  turnHours: number;
  inviteeIds: string[];
  firstTrackId: string;
}

/** POST /api/v1/community/corpse/:id/turns */
export interface PlayTurnInput {
  position: number;
  trackId: string;
  connection: string;
  explanation: string;
}

// ---------------------------------------------------------------- TuneMate Weekly

export interface WeeklyFeature {
  section: WeeklySection;
  rank: number;
  target_type: "song_of_day" | "hot_take" | "bin" | "mixtape" | "challenge_submission" | "corpse";
  target_id: string;
  author_id: string | null;
  reason: string | null;
  snapshot: Record<string, unknown>;
}

export interface WeeklyIssue {
  id: string | null;
  issue_no: number | null;
  week_start: string;
  week_end: string;
  quiet: boolean;
  stats: WeeklyStats;
  published_at: string | null;
}

/** One printed issue, with only the features this reader may still see. */
export interface WeeklyIssueView {
  issue: WeeklyIssue;
  features: WeeklyFeature[];
  authors: Authors;
}

export type BackIssue = { issue_no: number; week_start: string; week_end: string };

/**
 * GET /api/v1/community/weekly (latest; the first read on or after Monday prints last week's issue) and
 * GET /api/v1/community/weekly/:no. `?preview=1` lets admins proof the week in progress.
 */
export interface Weekly {
  current: WeeklyIssueView | null;
  /** Newest first. */
  backIssues: BackIssue[];
  /** The latest issue isn't last week's (last week was too quiet to print). */
  quietLastWeek: boolean;
  /** Next Monday, YYYY-MM-DD. */
  nextIssueOn: string;
  /** Printing this week's issue failed; try again shortly. */
  printFailed: boolean;
  preview: boolean;
  isAdmin: boolean;
}

// ---------------------------------------------------------------- Moderation (admins only)

export interface ModerationReport {
  id: string;
  reporter_id: string;
  target_type: ReportTarget;
  target_id: string;
  reason: string;
  details: string | null;
  created_at: string;
  /** What was reported, or null when it's already gone. */
  item: { user_id: string; text: string; link: { type: ReportTarget; id: string; take_id?: string; day?: string; challenge_id?: string } } | null;
}

/** A report about a person (from a profile or chat), rather than a post. */
export interface PersonReport {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: string;
  details: string | null;
  /** Set when the report was filed from a chat. */
  connection_id: string | null;
  created_at: string;
}

/** GET /api/v1/community/moderation (404 for non-admins). */
export interface ModerationQueue {
  reports: ModerationReport[];
  people: PersonReport[];
  authors: Authors;
}

// ---------------------------------------------------------------- Hub tiles (wording shared by web and app)

export type HubTileId = "weekly" | "mixtapes" | "today" | "challenge" | "takes" | "bins" | "corpse";
export interface HubTile {
  id: HubTileId;
  kicker: string;
  title: string;
  note: string;
  /** A sticker on the tile ("2 new", "your move"). */
  badge: string | null;
  /** The title is a quote (a hot take), set smaller in the serif. */
  quote: boolean;
}

/** What each community corner says right now. `weekday` formats a date as a weekday name. */
export function hubTiles(hub: CommunityHub, weekday: (iso: string) => string = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: "long" })): HubTile[] {
  const tapes = hub.mixtapes.total;
  const unseen = hub.mixtapes.unseen;
  const songs = hub.songOfDay.songs.length;
  const ch = hub.challenge;
  const take = hub.latestTake;
  const turns = hub.corpseTurns;
  const tile = (id: HubTileId, kicker: string, title: string, note: string, badge: string | null = null, quote = false): HubTile => ({ id, kicker, title, note, badge, quote });
  return [
    tile(
      "weekly",
      "TuneMate Weekly",
      hub.weekly ? `Issue ${hub.weekly.issue_no} is out` : "The first issue is coming",
      hub.weekly ? "Last week's best songs, fights, finds and mixtapes, on one page." : "Every Monday, a zine made from what members did the week before.",
    ),
    tile(
      "mixtapes",
      "Mixtape exchange",
      "Make someone a mixtape",
      tapes ? `${tapes} mixtape${tapes === 1 ? "" : "s"} in your mailbox${unseen ? `, ${unseen} unopened` : ""}.` : "Five to ten songs, a title and a note, for one of your matches.",
      unseen > 0 ? `${unseen} new` : null,
    ),
    tile(
      "today",
      "Song of the day",
      hub.songOfDay.sharedToday ? "Today's songs" : "Your slot is open",
      songs ? `${songs}${songs === 6 ? "+" : ""} shared today` : "Nobody has shared a song yet today. Go first.",
    ),
    tile("challenge", "5-song challenge", ch ? ch.title : "Between rounds", ch ? `${ch.entries} entries so far. Closes ${weekday(ch.ends_at)}` : "See past challenges and everyone's five."),
    tile("takes", "Hot takes", take ? `“${take.body}”` : "Say the unpopular thing", take ? `${take.votes} votes on this one, ${hub.takeCount} takes in all` : "Agree, disagree, argue it out.", null, Boolean(take)),
    tile(
      "bins",
      "Dusty bins",
      "Dig for rare songs",
      hub.binCount ? `${hub.binCount} songs only one or two people here have. Owners stay anonymous.` : "Deep cuts and forgotten classics, once more people share playlists.",
    ),
    tile(
      "corpse",
      "Exquisite corpse",
      turns ? "It's your turn" : "Make one blind",
      turns ? `${turns} chain${turns === 1 ? " is" : "s are"} waiting on your song.` : "A 10-song playlist made blind, one song each, revealed at the end.",
      turns > 0 ? "your move" : null,
    ),
  ];
}
