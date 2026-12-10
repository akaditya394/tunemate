/**
 * Whether Spotify playlist imports are switched on (a Spotify developer app's keys are set).
 * Since Feb 2026 a Development Mode app only serves 5 allowlisted users, so Tunemate runs
 * YouTube-only by default and shows Spotify users how to move a playlist over instead.
 * Song links in chat don't need this: they use Spotify's public embed.
 */
export function spotifyImportsEnabled() {
  return Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);
}
