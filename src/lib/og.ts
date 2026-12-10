/** Shared helpers for generated share images (next/og). */

export const OG = {
  paper: "#f2ece0",
  paperLight: "#faf6ee",
  ink: "#1b1915",
  soft: "#3a362f",
  muted: "#6f675b",
  red: "#e5432d",
  blue: "#2b44c9",
  yellow: "#f5d547",
  green: "#2f8f5b",
  pink: "#f08fb0",
};

/** Loads just the glyphs needed from Google Fonts (free, no key). Returns null if offline. */
export async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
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

export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
