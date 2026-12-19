/**
 * Which playlists may feed taste profiles, matches and the Dusty Bins.
 *
 * YOUTUBE_IN_MATCHING=off leaves YouTube playlists in the crate to show and play, but stops working anything
 * out from them, in case YouTube's developer policy team says they can't be used that way. After changing it,
 * run `npm run recompute`.
 */
export function countsForTaste(platform: string): boolean {
  return platform !== "youtube" || process.env.YOUTUBE_IN_MATCHING !== "off";
}
