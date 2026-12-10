/**
 * Rich previews for song/playlist links pasted into chat.
 * Only recognised music hosts are fetched, and only through their fixed oEmbed
 * endpoints, so user input can never make the server fetch an arbitrary URL.
 */
import { fetchJson } from "./http";

export interface LinkPreview {
  platform: "spotify" | "youtube" | "apple";
  kind: "track" | "album" | "playlist" | "artist" | "episode" | "video";
  url: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  embedUrl: string | null;
}

type Parsed = Omit<LinkPreview, "title" | "subtitle" | "imageUrl"> & { oembed: string | null };

const URL_RE = /https?:\/\/[^\s<>"]+/gi;

export function parseMusicLink(raw: string): Parsed | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();

  if (host === "open.spotify.com") {
    const m = /^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|artist|episode)\/([A-Za-z0-9]{10,40})/.exec(url.pathname);
    if (!m) return null;
    const [, kind, id] = m;
    const clean = `https://open.spotify.com/${kind}/${id}`;
    return {
      platform: "spotify",
      kind: kind as LinkPreview["kind"],
      url: clean,
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}`,
      oembed: `https://open.spotify.com/oembed?url=${encodeURIComponent(clean)}`,
    };
  }

  if (/(^|\.)youtube\.com$/.test(host) || host === "youtu.be") {
    const list = url.searchParams.get("list");
    const v = host === "youtu.be" ? url.pathname.slice(1) : url.searchParams.get("v");
    if (v && /^[A-Za-z0-9_-]{6,20}$/.test(v)) {
      const canonical = `https://www.youtube.com/watch?v=${v}`;
      return {
        platform: "youtube",
        kind: "video",
        url: host.startsWith("music.") ? `https://music.youtube.com/watch?v=${v}` : canonical,
        embedUrl: `https://www.youtube.com/embed/${v}`,
        oembed: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(canonical)}`,
      };
    }
    if (list && /^[A-Za-z0-9_-]{10,64}$/.test(list)) {
      const canonical = `https://www.youtube.com/playlist?list=${list}`;
      return {
        platform: "youtube",
        kind: "playlist",
        url: host.startsWith("music.") ? `https://music.youtube.com/playlist?list=${list}` : canonical,
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${list}`,
        oembed: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(canonical)}`,
      };
    }
    return null;
  }

  if (host === "music.apple.com") {
    const kind = /\/(album|playlist|song|artist)\//.exec(url.pathname)?.[1];
    if (!kind) return null;
    return {
      platform: "apple",
      kind: kind === "song" ? "track" : (kind as LinkPreview["kind"]),
      url: url.toString(),
      embedUrl: `https://embed.music.apple.com${url.pathname}${url.search}`,
      oembed: null,
    };
  }
  return null;
}

export function findMusicLink(text: string): Parsed | null {
  for (const m of text.match(URL_RE) ?? []) {
    const parsed = parseMusicLink(m.replace(/[),.!?]+$/, ""));
    if (parsed) return parsed;
  }
  return null;
}

export async function buildPreview(text: string): Promise<LinkPreview | null> {
  const parsed = findMusicLink(text);
  if (!parsed) return null;
  const { oembed, ...base } = parsed;
  const fallbackTitle = `${base.platform === "apple" ? "Apple Music" : base.platform === "spotify" ? "Spotify" : "YouTube"} ${base.kind}`;
  if (!oembed) return { ...base, title: fallbackTitle, subtitle: null, imageUrl: null };
  try {
    const res = await fetchJson(oembed, {}, { retries: 0, timeoutMs: 5000 });
    if (res.status !== 200 || !res.body?.title) throw new Error("no oembed");
    return {
      ...base,
      title: String(res.body.title).slice(0, 200),
      subtitle: res.body.author_name ? String(res.body.author_name).slice(0, 120) : null,
      imageUrl: typeof res.body.thumbnail_url === "string" ? res.body.thumbnail_url : null,
    };
  } catch {
    return { ...base, title: fallbackTitle, subtitle: null, imageUrl: null };
  }
}
