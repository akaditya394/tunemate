/**
 * API v1 contracts for people: matches and discovery, member profiles, connections, chat and safety.
 * Shared by the Next.js routes and the Android app.
 */
import type { ConnectionState } from "../connections";
import type { LinkPreview } from "../music/links";
import type { MatchDetails } from "../taste/scoring";
import type { Dna, Personality } from "../taste/profile";
import type { Icebreaker } from "../icebreakers";

export type { ConnectionState, LinkPreview, MatchDetails, Icebreaker };

/** Plain outcome of an action the person took. */
export type ActionResult = { ok: true; status?: string } | { ok: false; error: string };

/** One artwork tile for collages. */
export interface ArtItem {
  url: string;
  seed: string;
  alt?: string;
}

export interface PersonLite {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

// ---------------------------------------------------------------- People (matches + discovery)

export const MATCH_SORTS = [
  { id: "score", label: "Best match" },
  { id: "artists", label: "Most shared artists" },
  { id: "songs", label: "Most shared songs" },
] as const;
export type MatchSort = (typeof MATCH_SORTS)[number]["id"];

export function parseMatchSort(v: unknown): MatchSort {
  return MATCH_SORTS.some((s) => s.id === v) ? (v as MatchSort) : "score";
}

export interface PersonCard {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  city: string | null;
  age: number | null;
  bio: string | null;
  score: number;
  details: MatchDetails;
}

export type DiscoveryStatus = "shown" | "interested" | "skipped";
export interface Discovery extends PersonCard {
  status: DiscoveryStatus;
}

export interface RankedMatch extends PersonCard {
  /** Taste rank (1 = best score), whatever order the list is sorted in. */
  rank: number;
  connection: ConnectionState;
}

/** "On your desk": things actually waiting for this member. */
export type DeskKind = "requests" | "turn" | "tapes" | "weekly" | "today";
export interface DeskItem {
  kind: DeskKind;
  /** How many are waiting; for "weekly" it's the latest issue number. */
  count: number;
}

/** Shared wording for desk items, so the web and the app say the same thing. */
export function deskCopy(item: DeskItem): { label: string; note: string; tone: "red" | "yellow" | "blue" | "glass"; count: string } {
  const n = item.count;
  switch (item.kind) {
    case "requests":
      return { count: String(n), label: n === 1 ? "Request" : "Requests", note: "Someone wants to talk music.", tone: "red" };
    case "turn":
      return { count: String(n), label: "Your turn", note: "An exquisite corpse is waiting on your song.", tone: "yellow" };
    case "tapes":
      return { count: String(n), label: n === 1 ? "New tape" : "New tapes", note: "Unplayed in your mailbox.", tone: "blue" };
    case "weekly":
      return { count: `No.${String(n).padStart(2, "0")}`, label: "Weekly", note: "The latest issue is out.", tone: "glass" };
    case "today":
      return { count: String(n), label: "Songs today", note: "Shared for the song of the day.", tone: "glass" };
  }
}

/** Why there's nothing to rank yet (or "active"). */
export type PeopleState = "hidden" | "no_tracks" | "no_matches" | "active";

/** GET /api/v1/people?sort= */
export interface People {
  firstName: string;
  /** "🦘 The Genre Hopper", when the member has a v2 profile. */
  personality: string | null;
  /** The member's own most-repeated sleeves (up to 9). */
  art: ArtItem[];
  desk: DeskItem[];
  state: PeopleState;
  twin: (PersonCard & { connection: ConnectionState }) | null;
  discoveries: Discovery[];
  sort: MatchSort;
  matches: RankedMatch[];
}

/** POST /api/v1/discoveries/:otherId */
export interface DiscoveryAction {
  action: "interested" | "skip";
}

// ---------------------------------------------------------------- Member profile

export interface MemberDna {
  personality: Personality;
  topArtists: { key: string; name: string }[];
  topFamilies: { name: string; share: number }[];
  scores: Pick<Dna, "diversity" | "exploration" | "nostalgia">;
  /** Songs in more than one of their playlists when there are any, else songs from their crate. */
  favouriteTracks: { key: string; name: string; artist: string; art: string | null }[];
  favouritesAreRepeats: boolean;
  /** Their own sleeves for the header collage (up to 9). */
  shelfArt: ArtItem[];
}

export interface MemberTape {
  id: string;
  title: string;
  theme: string;
  creatorName: string;
  trackCount: number;
  covers: { position: number; art_url: string | null; title: string; artist: string }[];
}

export interface MemberPlaylist {
  id: string;
  platform: "spotify" | "youtube" | "apple" | "demo" | "manual";
  title: string;
  cover_url: string | null;
  track_count: number;
  created_at: string;
}

export interface TodaySong {
  track_id: string | null;
  title: string;
  artist: string;
  art_url: string | null;
  url: string | null;
  note: string | null;
}

/** GET /api/v1/members/:id (404 when hidden, blocked or nonexistent: they all look the same). */
export interface Member {
  profile: { id: string; display_name: string; avatar_url: string | null; bio: string | null; city: string | null; age: number | null };
  match: { score: number; details: MatchDetails } | null;
  connection: ConnectionState;
  dna: MemberDna | null;
  todaySong: TodaySong | null;
  tapes: MemberTape[];
  playlists: MemberPlaylist[];
  /** Whether the viewer may make them a mixtape (matched or connected). */
  canSendTape: boolean;
}

/** GET /api/v1/members/:id/icebreakers?refresh=1 */
export type IcebreakersResult = { ok: true; questions: Icebreaker[]; connectionId: string | null } | { ok: false; error: string };

// ---------------------------------------------------------------- Connections and chat

export interface InboxEntry {
  connectionId: string;
  other: PersonLite;
  /** Match score, when they're in your matches. */
  score: number | null;
  created_at: string;
}

export interface ChatSummary extends InboxEntry {
  last: { body: string; created_at: string; mine: boolean } | null;
}

/** GET /api/v1/connections */
export interface Inbox {
  incoming: InboxEntry[];
  outgoing: InboxEntry[];
  /** Most recent activity first. */
  chats: ChatSummary[];
}

/** POST /api/v1/connections */
export interface ConnectInput {
  otherId: string;
}

/** POST /api/v1/connections/:id/respond */
export interface RespondInput {
  accept: boolean;
}

export interface ChatMessage {
  id: string;
  connection_id: string;
  sender_id: string;
  body: string;
  preview: LinkPreview | null;
  created_at: string;
}

export const MESSAGE_MAX = 2000;

/** GET /api/v1/chats/:connectionId (latest 200 messages, oldest first). */
export interface Chat {
  connectionId: string;
  me: string;
  other: PersonLite;
  score: number | null;
  messages: ChatMessage[];
}

/** POST /api/v1/chats/:connectionId/messages */
export interface SendMessageInput {
  body: string;
}
export type SendMessageResult = { ok: true; message: ChatMessage } | { ok: false; error: string };

/** Problem with a message before sending, or null. */
export function checkMessage(body: string): string | null {
  const text = body.trim();
  if (!text) return "Message is empty.";
  if (text.length > MESSAGE_MAX) return "Message is too long.";
  return null;
}

// ---------------------------------------------------------------- Safety

export const REPORT_REASONS = [
  { id: "spam", label: "Spam or scam" },
  { id: "harassment", label: "Harassment or hate" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "fake", label: "Fake profile" },
  { id: "other", label: "Something else" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["id"];

/** POST /api/v1/reports */
export interface ReportInput {
  otherId: string;
  reason: ReportReason;
  details?: string;
  connectionId?: string;
}
