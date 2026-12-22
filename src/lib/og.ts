/** Shared helpers for generated share images (next/og). */

/** A share card is a poster: black on pink (packages/core/src/tokens/tiles), as hex for Satori. */
export const OG = {
  night: "#ffa0ec",
  light: "#110f12",
  dim: "#2c262e",
  track: "#e67ad0",
  ink: "#110f12",
};

/** A headline: the tall heavy face, in capitals. */
export const MAST = { fontFamily: "Anybody", fontWeight: 900, textTransform: "uppercase", color: OG.ink } as const;

/** Loads just the glyphs needed from Google Fonts (free, no key). Returns null if offline. */
async function googleFont(family: string, axes: string, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:${axes}&text=${encodeURIComponent(text)}`, {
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

/** Schibsted Grotesk, medium and heavy, and Anybody for headlines, cut down to the letters in `text`. Empty when offline: Satori's own font steps in. */
export async function brandFonts(text: string) {
  const letters = [...new Set(text + text.toUpperCase())].sort().join("");
  const faces = [
    { name: "Schibsted", weight: 500, family: "Schibsted Grotesk", axes: "wght@500" },
    { name: "Schibsted", weight: 800, family: "Schibsted Grotesk", axes: "wght@800" },
    // Google rounds the width to a cut it has ready: 70 gives 62.5%, the website's width; 62 would give 50%.
    { name: "Anybody", weight: 900, family: "Anybody", axes: "wdth,wght@70,900" },
  ] as const;
  const files = await Promise.all(faces.map(async (f) => ({ ...f, data: await googleFont(f.family, f.axes, letters) })));
  const fonts = files.flatMap(({ name, weight, data }) => (data ? [{ name, data, weight, style: "normal" as const }] : []));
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
