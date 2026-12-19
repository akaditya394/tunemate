/** Shared helpers for generated share images (next/og). */

/** The night palette (packages/core/src/tokens), as hex for Satori. */
export const OG = {
  night: "#12110e",
  light: "#fff8e7",
  dim: "#b5ac97",
  ink: "#1b1915",
  coral: "#f25c46",
  yellow: "#f5d547",
  mint: "#5cc48a",
  pink: "#f4a0be",
};

/** Loads just the glyphs needed from Google Fonts (free, no key). Returns null if offline. */
async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1)" },
      next: { revalidate: 86400 },
    }).then((r) => r.text());
    const url = /src: url\((.+?)\) format\('(opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

/** Familjen Grotesk, medium and bold, cut down to the letters in `text`. Empty when offline: Satori's own font steps in. */
export async function brandFonts(text: string) {
  const letters = [...new Set(text)].sort().join("");
  const files = await Promise.all(([500, 700] as const).map(async (weight) => ({ weight, data: await googleFont("Familjen Grotesk", weight, letters) })));
  const fonts = files.flatMap(({ weight, data }) => (data ? [{ name: "Familjen", data, weight, style: "normal" as const }] : []));
  return fonts.length ? fonts : undefined;
}

export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
