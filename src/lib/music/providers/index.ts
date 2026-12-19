import type { MusicProvider, Platform, PlaylistRef } from "@tunemate/core/music/types";
import { ProviderError } from "@tunemate/core/music/types";
import { spotifyProvider } from "./spotify";
import { youtubeProvider } from "./youtube";
import { appleMusicProvider } from "./apple";

/** Registry of supported platforms. Order matters only for URL detection. */
export const providers: Record<Exclude<Platform, "demo" | "manual">, MusicProvider> = {
  spotify: spotifyProvider,
  youtube: youtubeProvider,
  apple: appleMusicProvider,
};

export function getProvider(platform: Platform): MusicProvider | null {
  if (platform === "demo" || platform === "manual") return null;
  return providers[platform] ?? null;
}

export function parsePlaylistUrl(raw: string): PlaylistRef {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new ProviderError("UNSUPPORTED", "That doesn't look like a link.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:" && url.protocol !== "spotify:") {
    throw new ProviderError("UNSUPPORTED", "Only web links are supported.");
  }
  for (const provider of Object.values(providers)) {
    const id = provider.parsePlaylistUrl(url);
    if (id) return { platform: provider.platform, id, url: url.toString() };
  }
  throw new ProviderError(
    "UNSUPPORTED",
    "Paste a YouTube Music or YouTube playlist link.",
  );
}

export function embedUrlFor(platform: Platform, externalId: string): string | null {
  return getProvider(platform)?.embedUrl(externalId) ?? null;
}
