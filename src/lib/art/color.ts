/**
 * Picks an accent colour from a tiny sample of album art (RGBA pixels, e.g. a 16x16 canvas).
 * Vivid pixels count for more than greys, so a red sleeve on a white background reads as red.
 * The result is nudged into a range that glows softly on black and on paper, never neon.
 * Returns "r g b" (space-separated channels for rgb(var(--glow) / a)), or null for flat greyscale art.
 */
export function pickAccent(data: ArrayLike<number>): string | null {
  let r = 0;
  let g = 0;
  let b = 0;
  let weight = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) continue; // transparent
    const pr = data[i] / 255;
    const pg = data[i + 1] / 255;
    const pb = data[i + 2] / 255;
    const max = Math.max(pr, pg, pb);
    const min = Math.min(pr, pg, pb);
    const sat = max === 0 ? 0 : (max - min) / max;
    // Skip near-black and near-white: they say nothing about the sleeve's colour.
    if (max < 0.12 || (min > 0.9 && sat < 0.1)) continue;
    const w = sat * sat * max + 0.002;
    r += pr * w;
    g += pg * w;
    b += pb * w;
    weight += w;
  }
  if (weight < 0.05) return null;
  const [h, s] = rgbToHsl(r / weight, g / weight, b / weight);
  if (s < 0.12) return null; // greyscale art: no tint rather than a muddy one
  const [cr, cg, cb] = hslToRgb(h, clamp(s, 0.45, 0.75), 0.56);
  return `${Math.round(cr * 255)} ${Math.round(cg * 255)} ${Math.round(cb * 255)}`;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6 : max === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6;
  return [h, s, l];
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t: number) => {
    const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)];
}
