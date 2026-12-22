/** Shared helpers for generated share images (next/og). */

/** The site's dark look (packages/core/src/tokens/stage), as hex for Satori. */
export const OG = {
  night: "#0a0a0b",
  light: "#ffffff",
  dim: "#aaaaaf",
  track: "#2c2c30",
  coral: "#ff765e",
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

/** Schibsted Grotesk, medium and heavy, cut down to the letters in `text`. Empty when offline: Satori's own font steps in. */
export async function brandFonts(text: string) {
  const letters = [...new Set(text)].sort().join("");
  const files = await Promise.all(([500, 800] as const).map(async (weight) => ({ weight, data: await googleFont("Schibsted Grotesk", weight, letters) })));
  const fonts = files.flatMap(({ weight, data }) => (data ? [{ name: "Schibsted", data, weight, style: "normal" as const }] : []));
  return fonts.length ? fonts : undefined;
}

export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Album art as data Satori can draw, or null when it can't be fetched. Only YouTube's image host is asked. */
export async function ogCover(url: string | null | undefined): Promise<string | null> {
  if (!url?.startsWith("https://i.ytimg.com/")) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), next: { revalidate: 86400 } });
    if (!res.ok) return null;
    return `data:${res.headers.get("content-type") ?? "image/jpeg"};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}
