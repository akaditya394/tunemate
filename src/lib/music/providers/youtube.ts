/**
 * YouTube / YouTube Music provider (YouTube Data API v3).
 *
 * Pasted links use the server API key (public and unlisted playlists). When the user has
 * connected their Google account, their OAuth token is used instead, so their private
 * playlists work too and quota is charged to the same project either way.
 *
 * YouTube has no artist or genre objects, so we derive them:
 *  - Artist: "Song · Artist · Artist" line in auto-generated ("- Topic") descriptions,
 *    else "Artist - Title" video titles, else the channel name.
 *  - Release year: "Released on: YYYY-MM-DD" in Topic descriptions (never the upload date).
 *  - Genres: music topic categories from `topicDetails` (e.g. .../wiki/Hip_hop_music).
 * Quota: ~1 unit per call; a 500-track playlist costs about 21 units.
 */
import { fetchJson, yearFromDate } from "@tunemate/core/music/http";
import type { MusicProvider, NormalizedPlaylist, NormalizedTrack, NormalizedArtist } from "@tunemate/core/music/types";
import { ProviderError } from "@tunemate/core/music/types";
import { cleanYouTubeChannel, nameKey } from "@tunemate/core/music/normalize";
import { getYouTubeAccessToken } from "@/lib/youtube/oauth";

const API = "https://www.googleapis.com/youtube/v3";
const MAX_TRACKS = 500;

/** Wikipedia topic slugs YouTube uses for music, mapped to genre tags. */
const MUSIC_TOPICS: Record<string, string> = {
  Pop_music: "pop",
  Rock_music: "rock",
  Hip_hop_music: "hip hop",
  Electronic_music: "electronic",
  Rhythm_and_blues: "r&b",
  Soul_music: "soul",
  Jazz: "jazz",
  Blues: "blues",
  Country_music: "country",
  Reggae: "reggae",
  Classical_music: "classical",
  Independent_music: "indie",
  Music_of_Asia: "asian music",
  Music_of_Latin_America: "latin",
  Christian_music: "christian",
  Vocal_music: "vocal",
};

function key(): string {
  const k = process.env.YOUTUBE_API_KEY;
  if (!k) throw new ProviderError("NOT_CONFIGURED", "YouTube isn't configured on this server (missing YOUTUBE_API_KEY).");
  return k;
}

async function yt(path: string, params: Record<string, string>, accessToken?: string | null) {
  const qs = new URLSearchParams(accessToken ? params : { ...params, key: key() });
  const res = await fetchJson(`${API}/${path}?${qs}`, accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {});
  if (res.status === 401 && accessToken) {
    throw new ProviderError("NEEDS_USER_AUTH", "Your YouTube connection expired. Reconnect YouTube Music and try again.");
  }
  if (res.status === 403) {
    const reason = res.body?.error?.errors?.[0]?.reason;
    if (reason === "quotaExceeded" || reason === "rateLimitExceeded") {
      throw new ProviderError("RATE_LIMITED", "YouTube's daily quota is used up. Try again later.");
    }
    throw new ProviderError("PRIVATE", "YouTube won't share that playlist. Make sure it's public or unlisted.");
  }
  if (res.status >= 400) {
    throw new ProviderError("UPSTREAM", `YouTube returned an error (${res.status}).`);
  }
  return res.body;
}

export function parseIsoDuration(iso: string | undefined): number | null {
  if (!iso) return null;
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return null;
  const [, d, h, min, s] = m.map((x) => Number(x ?? 0));
  return ((d * 24 + h) * 3600 + min * 60 + s) * 1000;
}

/** Pull artists/album/year out of a YouTube Music auto-generated description. */
export function parseTopicDescription(desc: string | undefined) {
  if (!desc || !/Provided to YouTube by/i.test(desc)) return null;
  const lines = desc.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const credit = lines.find((l) => l.includes(" · "));
  if (!credit) return null;
  const [, ...artists] = credit.split(" · ").map((s) => s.trim());
  const creditIdx = lines.indexOf(credit);
  const album = lines[creditIdx + 1] && !lines[creditIdx + 1].startsWith("℗") ? lines[creditIdx + 1] : null;
  const released = /Released on:\s*(\d{4}-\d{2}-\d{2})/i.exec(desc)?.[1];
  return { artists: artists.filter(Boolean), album, releaseYear: yearFromDate(released) };
}

/** "Artist - Song (Official Video)" -> { artist, title } */
export function splitVideoTitle(title: string) {
  const cleaned = title.replace(/\s*[([](official|lyric|audio|video|hd|4k|visualizer|music video)[^)\]]*[)\]]/gi, "").trim();
  const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(cleaned);
  if (!m) return { artist: null, title: cleaned };
  return { artist: m[1].trim(), title: m[2].trim() };
}

function topicGenres(categories: string[] | undefined): string[] {
  if (!categories) return [];
  const out = new Set<string>();
  for (const url of categories) {
    const slug = decodeURIComponent(url.split("/wiki/")[1] ?? "");
    if (MUSIC_TOPICS[slug]) out.add(MUSIC_TOPICS[slug]);
  }
  return [...out];
}

/** The parts of a YouTube video resource we read. */
interface YouTubeVideo {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: { default?: { url: string }; medium?: { url: string }; high?: { url: string } };
  };
  contentDetails?: { duration?: string };
  topicDetails?: { topicCategories?: string[] };
}

export const youtubeProvider: MusicProvider = {
  platform: "youtube",
  label: "YouTube Music",

  isConfigured() {
    return Boolean(process.env.YOUTUBE_API_KEY);
  },

  parsePlaylistUrl(url) {
    if (!/(^|\.)(youtube\.com|youtu\.be)$/i.test(url.hostname)) return null;
    const list = url.searchParams.get("list");
    if (!list || !/^[A-Za-z0-9_-]{10,64}$/.test(list)) return null;
    // Auto-generated mixes ("RD...") and private system lists can't be read through the API.
    if (/^(RD|LL$|WL$|LM$)/.test(list)) return null;
    return list;
  },

  embedUrl(id) {
    return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(id)}`;
  },

  async fetchPlaylist(id, ctx): Promise<NormalizedPlaylist> {
    const token = ctx.userId ? await getYouTubeAccessToken(ctx.userId).catch(() => null) : null;
    const meta = await yt("playlists", { part: "snippet,contentDetails,status", id }, token);
    const pl = meta?.items?.[0];
    if (!pl) throw new ProviderError("NOT_FOUND", "YouTube couldn't find that playlist. Is it public or unlisted?");

    // 1. Collect video ids in playlist order.
    const videoIds: string[] = [];
    let pageToken: string | undefined;
    do {
      const page = await yt("playlistItems", {
        part: "contentDetails,status",
        playlistId: id,
        maxResults: "50",
        ...(pageToken ? { pageToken } : {}),
      }, token);
      for (const it of page.items ?? []) {
        if (it.status?.privacyStatus === "private") continue;
        const vid = it.contentDetails?.videoId;
        if (vid) videoIds.push(vid);
      }
      pageToken = page.nextPageToken;
    } while (pageToken && videoIds.length < MAX_TRACKS);
    const ids = videoIds.slice(0, MAX_TRACKS);

    // 2. Video details in batches of 50.
    const byId = new Map<string, YouTubeVideo>();
    for (let i = 0; i < ids.length; i += 50) {
      const batch = await yt("videos", {
        part: "snippet,contentDetails,topicDetails",
        id: ids.slice(i, i + 50).join(","),
        maxResults: "50",
      }, token);
      for (const v of batch.items ?? []) byId.set(v.id, v);
    }

    const tracks: NormalizedTrack[] = [];
    for (const vid of ids) {
      const v = byId.get(vid);
      if (!v) continue; // deleted or private
      const sn = v.snippet ?? {};
      const genres = topicGenres(v.topicDetails?.topicCategories);
      const topic = parseTopicDescription(sn.description);
      let title: string = sn.title ?? "Unknown";
      let artistNames: string[];
      if (topic?.artists.length) {
        artistNames = topic.artists;
      } else {
        const split = splitVideoTitle(title);
        title = split.title;
        artistNames = [split.artist ?? cleanYouTubeChannel(sn.channelTitle ?? "Unknown artist")];
      }
      // Topic categories describe this video, so they go on the track, not on every artist forever.
      const artists: NormalizedArtist[] = artistNames.map((name) => ({
        externalId: `yt:${nameKey(name)}`,
        name,
      }));
      tracks.push({
        externalId: vid,
        name: title,
        album: topic?.album ?? null,
        albumArtUrl: sn.thumbnails?.medium?.url ?? sn.thumbnails?.default?.url ?? null,
        durationMs: parseIsoDuration(v.contentDetails?.duration),
        releaseYear: topic?.releaseYear ?? null,
        isrc: null,
        url: `https://music.youtube.com/watch?v=${vid}`,
        genres,
        artists,
      });
    }

    const thumbs = pl.snippet?.thumbnails ?? {};
    return {
      platform: "youtube",
      externalId: id,
      url: `https://music.youtube.com/playlist?list=${id}`,
      title: pl.snippet?.title ?? "Untitled playlist",
      description: pl.snippet?.description || null,
      coverUrl: (thumbs.maxres ?? thumbs.high ?? thumbs.medium ?? thumbs.default)?.url ?? null,
      ownerName: pl.snippet?.channelTitle ? cleanYouTubeChannel(pl.snippet.channelTitle) : null,
      tracks,
      totalTracks: pl.contentDetails?.itemCount ?? tracks.length,
      isPrivate: pl.status?.privacyStatus === "private",
    };
  },
};

/** The connected user's own YouTube playlists (YouTube Music playlists included), for the picker. */
export async function listMyYouTubePlaylists(userId: string) {
  const token = await getYouTubeAccessToken(userId);
  if (!token) throw new ProviderError("NEEDS_USER_AUTH", "Your YouTube connection expired. Reconnect YouTube Music and try again.");
  const out: { id: string; title: string; description: string | null; coverUrl: string | null; trackCount: number | null; privacy: string | null }[] = [];
  let pageToken: string | undefined;
  do {
    const page = await yt("playlists", { part: "snippet,contentDetails,status", mine: "true", maxResults: "50", ...(pageToken ? { pageToken } : {}) }, token);
    for (const p of page.items ?? []) {
      const thumbs = p.snippet?.thumbnails ?? {};
      out.push({
        id: p.id,
        title: p.snippet?.title ?? "Untitled playlist",
        description: p.snippet?.description || null,
        coverUrl: (thumbs.medium ?? thumbs.high ?? thumbs.default)?.url ?? null,
        trackCount: p.contentDetails?.itemCount ?? null,
        privacy: p.status?.privacyStatus ?? null,
      });
    }
    pageToken = page.nextPageToken;
  } while (pageToken && out.length < 200);
  return out;
}
