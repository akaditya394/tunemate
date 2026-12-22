/** The YouTube video behind a song, from its link or its artwork. Null for songs from anywhere else. */
export function videoId(...urls: (string | null | undefined)[]): string | null {
  for (const u of urls) {
    const m = u?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|i\.ytimg\.com\/vi\/)([\w-]{11})(?![\w-])/);
    if (m) return m[1]!;
  }
  return null;
}
