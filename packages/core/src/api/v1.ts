/**
 * TuneMate API v1 contracts: request and response shapes for /api/v1/*, shared by the Next.js route
 * handlers (which implement them) and the Android app (which calls them). Change a shape here and both
 * sides stop type-checking until they agree.
 *
 * Auth: every endpoint takes `Authorization: Bearer <Supabase access token>`. Errors are `ApiError`
 * with a matching HTTP status.
 */
import type { TasteProfile } from "../taste/profile";

export const API_VERSION = "v1";

export interface ApiError {
  error: string;
  /** Machine-readable reason, e.g. "unauthorized", "invalid_input", "not_found". */
  code?: string;
}

// ---------------------------------------------------------------- Me / profile

export interface Me {
  id: string;
  email: string | null;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  age: number | null;
  discoverable: boolean;
}

/** PATCH /api/v1/me */
export interface ProfileInput {
  display_name: string;
  bio?: string | null;
  city?: string | null;
  age?: number | null;
  avatar_url?: string | null;
  discoverable: boolean;
}

export type SaveResult = { ok: true } | { ok?: false; error: string };

// ---------------------------------------------------------------- Crate (playlists)

export type Platform = "spotify" | "youtube" | "apple" | "demo";

export interface PlaylistSummary {
  id: string;
  platform: Platform;
  title: string;
  cover_url: string | null;
  track_count: number;
  hidden: boolean;
  include_in_analysis: boolean;
  owner_name: string | null;
}

export type AccountPlatform = "youtube";

/** A connected music account as the client sees it (never any tokens). */
export interface AccountStatus {
  platform: AccountPlatform;
  /** Server has the credentials needed to offer this platform at all. */
  available: boolean;
  /** Why it's unavailable, in plain words, when it is. */
  unavailableReason?: string;
  connected: boolean;
  status: "connected" | "expired" | null;
  accountLabel: string | null;
  connectedAt: string | null;
  lastSyncedAt: string | null;
}

/** GET /api/v1/playlists */
export interface Crate {
  playlists: PlaylistSummary[];
  accounts: AccountStatus[];
  spotifyLinked: boolean;
}

/** POST /api/v1/playlists: paste one or more links (any separator). */
export interface AddPlaylistsInput {
  links: string;
}

export interface AddPlaylistsResult {
  error?: string;
  results: { url: string; ok: boolean; message?: string; playlistId?: string }[];
  needsSpotifyAuth?: boolean;
}

/** PATCH /api/v1/playlists/:id */
export interface PlaylistPatch {
  hidden: boolean;
}

// ---------------------------------------------------------------- Taste / Musical DNA

/** GET /api/v1/taste: `profile` is null until a playlist has been analysed. */
export interface Taste {
  profile: TasteProfile | null;
  /** Whether the public (visible-playlists-only) profile has tracks, i.e. the DNA card can be shared. */
  shareable: boolean;
  updated_at: string | null;
}
