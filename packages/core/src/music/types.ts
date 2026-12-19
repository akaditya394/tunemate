/**
 * Platform-neutral shapes every music provider returns. Adding a platform
 * (e.g. Apple Music) means implementing `MusicProvider` and registering it in
 * `providers/index.ts`; nothing downstream (ingest, taste, matching) changes.
 */

export type Platform = "spotify" | "youtube" | "apple" | "demo" | "manual";

export interface NormalizedArtist {
  externalId: string;
  name: string;
  /** Genre tags if the platform provides them inline (YouTube topic categories, seed data). */
  genres?: string[];
  imageUrl?: string | null;
}

export interface NormalizedTrack {
  externalId: string;
  name: string;
  album: string | null;
  albumArtUrl: string | null;
  durationMs: number | null;
  releaseYear: number | null;
  isrc: string | null;
  url: string | null;
  /** Genres of this song/video as the platform reported them (preferred over artist genres). */
  genres?: string[];
  artists: NormalizedArtist[];
}

export interface NormalizedPlaylist {
  platform: Platform;
  externalId: string;
  url: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  ownerName: string | null;
  tracks: NormalizedTrack[];
  /** Total tracks on the platform (may exceed `tracks.length` if we capped the import). */
  totalTracks: number;
  /** Private on the platform (only reachable through the owner's connected account). */
  isPrivate?: boolean;
}

export interface ArtistDetails {
  genres: string[];
  imageUrl: string | null;
}

export interface FetchContext {
  /** TuneMate user id, so a provider can use that user's linked account if needed. */
  userId?: string;
}

export interface PlaylistRef {
  platform: Platform;
  id: string;
  url: string;
}

export interface MusicProvider {
  platform: Platform;
  label: string;
  /** Recognise a playlist URL for this platform and extract its id. */
  parsePlaylistUrl(url: URL): string | null;
  fetchPlaylist(id: string, ctx: FetchContext): Promise<NormalizedPlaylist>;
  /** Optional: look up genres/images for artists not yet cached. */
  fetchArtistDetails?(externalIds: string[]): Promise<Map<string, ArtistDetails>>;
  /** URL for the platform's official embed player. */
  embedUrl(playlistId: string): string | null;
  isConfigured(): boolean;
}

export type ProviderErrorCode =
  | "NOT_CONFIGURED"
  | "NOT_FOUND"
  | "PRIVATE"
  | "NEEDS_USER_AUTH"
  | "RATE_LIMITED"
  | "UNSUPPORTED"
  | "UPSTREAM";

export class ProviderError extends Error {
  constructor(
    public code: ProviderErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
