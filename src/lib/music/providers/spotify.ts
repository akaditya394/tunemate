/**
 * Spotify provider.
 *
 * Current API rules this code is written against (checked Dec 2026):
 *  - Feb 2026 Development Mode changes: playlist contents (`items`) are only
 *    returned for playlists the *signed-in user* owns or collaborates on;
 *    `/playlists/{id}/tracks` was renamed to `/playlists/{id}/items` and the
 *    `track` key to `item`; batch `GET /artists` was removed; artist/track
 *    `popularity` was removed. Apps in Extended Quota Mode keep the old behaviour.
 *  - Nov 2024: audio-features, audio-analysis, recommendations and related-artists
 *    are unavailable to new apps. We use none of them.
 *
 * So: we first try an app-only (Client Credentials) token, which works for
 * Extended Quota apps. If Spotify withholds the items, we use the user's own
 * linked Spotify account (Authorization Code flow, see lib/spotify/tokens.ts).
 * Both `items`/`item` and the legacy `tracks`/`track` keys are accepted.
 */
import { fetchJson, mapLimit, yearFromDate } from "@tunemate/core/music/http";
import type { ArtistDetails, MusicProvider, NormalizedPlaylist, NormalizedTrack } from "@tunemate/core/music/types";
import { ProviderError } from "@tunemate/core/music/types";
import { getAppToken, getUserSpotifyToken } from "@/lib/spotify/tokens";

const API = "https://api.spotify.com/v1";
const MAX_TRACKS = 500;

function pickImage(images: { url: string; width?: number | null }[] | undefined, prefer: "small" | "large") {
  if (!images?.length) return null;
  // Spotify lists images widest first.
  if (prefer === "large") return images[0].url;
  return (images[1] ?? images[0]).url;
}

/** The parts of a Spotify track object we read (playlist items can also be episodes or local files). */
interface SpotifyTrack {
  type?: string;
  is_local?: boolean;
  id?: string | null;
  name?: string;
  duration_ms?: number;
  album?: { name?: string; images?: { url: string }[]; release_date?: string };
  external_ids?: { isrc?: string };
  external_urls?: { spotify?: string };
  artists?: ({ id?: string | null; name?: string } | null)[];
}

function mapTrack(t: SpotifyTrack | null | undefined): NormalizedTrack | null {
  if (!t || t.type !== "track" || t.is_local || !t.id) return null;
  return {
    externalId: t.id,
    name: t.name ?? "Unknown",
    album: t.album?.name ?? null,
    albumArtUrl: pickImage(t.album?.images, "small"),
    durationMs: t.duration_ms ?? null,
    releaseYear: yearFromDate(t.album?.release_date),
    isrc: t.external_ids?.isrc ?? null,
    url: t.external_urls?.spotify ?? null,
    artists: (t.artists ?? [])
      .filter((a): a is { id: string; name?: string } => !!a?.id)
      .map((a) => ({ externalId: a.id, name: a.name ?? "Unknown" })),
  };
}

async function api(path: string, token: string) {
  return fetchJson(path.startsWith("http") ? path : `${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export const spotifyProvider: MusicProvider = {
  platform: "spotify",
  label: "Spotify",

  isConfigured() {
    return Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);
  },

  parsePlaylistUrl(url) {
    if (url.protocol === "spotify:") {
      const m = /^playlist:([A-Za-z0-9]{10,40})$/.exec(url.pathname);
      return m?.[1] ?? null;
    }
    if (!/(^|\.)spotify\.com$/i.test(url.hostname)) return null;
    // https://open.spotify.com/playlist/{id} or /intl-xx/playlist/{id} or /embed/playlist/{id}
    const m = /\/playlist\/([A-Za-z0-9]{10,40})/.exec(url.pathname);
    return m?.[1] ?? null;
  },

  embedUrl(id) {
    return `https://open.spotify.com/embed/playlist/${encodeURIComponent(id)}?utm_source=generator&theme=0`;
  },

  async fetchPlaylist(id, ctx): Promise<NormalizedPlaylist> {
    if (!this.isConfigured()) {
      throw new ProviderError("NOT_CONFIGURED", "Spotify isn't configured on this server (missing SPOTIFY_CLIENT_ID/SECRET).");
    }
    const userToken = ctx.userId ? await getUserSpotifyToken(ctx.userId) : null;
    const token = userToken ?? (await getAppToken());

    const meta = await api(`/playlists/${encodeURIComponent(id)}`, token);
    if (meta.status === 404) {
      throw new ProviderError("NOT_FOUND", "Spotify couldn't find that playlist. Is it public?");
    }
    if (meta.status === 401 || meta.status === 403) {
      throw needsAuth(Boolean(userToken));
    }
    if (meta.status >= 400) {
      throw new ProviderError("UPSTREAM", `Spotify returned an error (${meta.status}).`);
    }

    const p = meta.body;
    let page = p.items ?? p.tracks; // `items` since Feb 2026, `tracks` before
    if (!page || !Array.isArray(page.items)) {
      // Metadata came back but Spotify withheld the contents.
      throw needsAuth(Boolean(userToken));
    }

    const total: number = page.total ?? page.items.length;
    const tracks: NormalizedTrack[] = [];
    for (;;) {
      for (const entry of page.items) {
        const t = mapTrack(entry?.item ?? entry?.track);
        if (t) tracks.push(t);
        if (tracks.length >= MAX_TRACKS) break;
      }
      if (tracks.length >= MAX_TRACKS || !page.next) break;
      const next = await api(page.next, token);
      if (next.status >= 400) break; // keep what we have
      page = next.body;
    }

    return {
      platform: "spotify",
      externalId: id,
      url: p.external_urls?.spotify ?? `https://open.spotify.com/playlist/${id}`,
      title: p.name ?? "Untitled playlist",
      description: stripHtml(p.description),
      coverUrl: pickImage(p.images, "large"),
      ownerName: p.owner?.display_name ?? null,
      tracks,
      totalTracks: total,
    };
  },

  async fetchArtistDetails(ids) {
    const out = new Map<string, ArtistDetails>();
    if (!ids.length || !this.isConfigured()) return out;
    const token = await getAppToken();
    // Batch GET /artists was removed in Feb 2026, so look artists up one by one (results are cached in the DB).
    await mapLimit(ids, 5, async (artistId) => {
      try {
        const res = await api(`/artists/${encodeURIComponent(artistId)}`, token);
        if (res.status === 200 && res.body) {
          out.set(artistId, {
            genres: Array.isArray(res.body.genres) ? res.body.genres : [],
            imageUrl: pickImage(res.body.images, "small"),
          });
        }
      } catch {
        // Missing genres just weaken one signal; never fail the import over it.
      }
    });
    return out;
  },
};

function needsAuth(usedUserToken: boolean) {
  return usedUserToken
    ? new ProviderError(
        "PRIVATE",
        "Spotify only shares the tracks of playlists you own or collaborate on. Add one of your own playlists (you can copy any playlist into a new one in Spotify).",
      )
    : new ProviderError(
        "NEEDS_USER_AUTH",
        "Spotify needs you to connect your account before TuneMate can read this playlist's tracks.",
      );
}

function stripHtml(s: string | null | undefined) {
  if (!s) return null;
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .trim() || null;
}
