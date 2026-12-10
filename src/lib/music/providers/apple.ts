/**
 * Apple Music is not supported for playlist imports. This provider only recognises Apple Music
 * playlist links so people get a clear "move it to YouTube Music" message instead of
 * "that doesn't look like a playlist link".
 */
import type { MusicProvider, NormalizedPlaylist } from "@tunemate/core/music/types";
import { ProviderError } from "@tunemate/core/music/types";

export const appleMusicProvider: MusicProvider = {
  platform: "apple",
  label: "Apple Music",

  isConfigured() {
    return false;
  },

  parsePlaylistUrl(url) {
    if (!/(^|\.)music\.apple\.com$/i.test(url.hostname)) return null;
    const m = /^\/([a-z]{2})\/playlist\/(?:[^/]+\/)?(pl\.[A-Za-z0-9-]+)/i.exec(url.pathname);
    return m ? `${m[2]}@${m[1].toLowerCase()}` : null;
  },

  embedUrl() {
    return null;
  },

  async fetchPlaylist(): Promise<NormalizedPlaylist> {
    throw new ProviderError("UNSUPPORTED", "Apple Music playlists can't be imported.");
  },

  async fetchArtistDetails() {
    return new Map();
  },
};
