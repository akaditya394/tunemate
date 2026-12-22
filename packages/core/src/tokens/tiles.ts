/**
 * The website's look: loud colour pairs and patterned tiles on a quiet page. Each section has a pair, and so does each
 * person. `pop` fills posters (always with black on it); `deep` is the other half of the pattern, and the accent by day.
 */
import type { Palette, Rgb } from "./index";

export const TILE_BLACK: Rgb = [17, 15, 18];
const WHITE: Rgb = [255, 255, 255];

export const PAIRS: readonly { deep: Rgb; pop: Rgb }[] = [
  { deep: [204, 38, 12], pop: [255, 160, 236] }, // red, pink
  { deep: [58, 56, 236], pop: [214, 255, 62] }, // cobalt, lime
  { deep: [6, 116, 62], pop: [164, 230, 255] }, // green, sky
  { deep: [142, 20, 104], pop: [255, 160, 112] }, // plum, peach
  { deep: [108, 40, 214], pop: [128, 246, 190] }, // violet, mint
  { deep: [172, 54, 0], pop: [255, 216, 46] }, // rust, yellow
];

/** A person's, playlist's or mixtape's own pair: the same one every time. */
export const pairOf = (seed: string) => hash(seed) % PAIRS.length;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
}

export const WEAVE_ROW = 20;
const UNIT = 10;
const MARGIN = 8;
/** Bands and gaps, in units. Every one adds up to 8, so rows line up when they slide. */
const RHYTHMS = [
  [2, 2, 2, 2],
  [3, 1, 1, 3],
  [1, 2, 3, 2],
  [4, 1, 2, 1],
  [1, 1, 2, 4],
  [2, 1, 1, 4],
];
/** How far each row leans, in units, first row then second. */
const LEANS = [
  [0, 0],
  [1, 1],
  [1, -1],
  [2, 0],
  [-1, -1],
];

/**
 * A pattern grown from a seed: the same person always gets the same one. Returns one SVG path per row, `cols` units
 * wide with spare on both sides so rows can slide. With `scores` (0 to 100) each row is one score, and the filled share of the row is that score.
 */
export function weave(seed: string, { cols = 16, rows = 6, scores }: { cols?: number; rows?: number; scores?: number[] } = {}): string[] {
  const h = hash(seed);
  const rhythm = RHYTHMS[h % RHYTHMS.length]!;
  const lean = LEANS[(h >>> 4) % LEANS.length]!;
  const shift = 1 + ((h >>> 8) % 5);
  return Array.from({ length: rows }, (_, r) => {
    const score = scores?.length ? scores[r % scores.length]! : null;
    const bands = score === null ? rhythm : [score * 0.08 * 0.62, (100 - score) * 0.08 * 0.5, score * 0.08 * 0.38, (100 - score) * 0.08 * 0.5];
    const skew = (score === null ? lean[r % 2]! : r % 2 ? -1 : 1) * UNIT;
    const y = r * WEAVE_ROW;
    let x = -MARGIN * 2 + ((r * shift) % 8);
    let d = "";
    for (let i = 0; x < cols + MARGIN; i++) {
      const w = bands[i % 4]!;
      const [a, b] = [Math.round(x * UNIT * 10) / 10, Math.round((x + w) * UNIT * 10) / 10];
      if (i % 2 === 0 && w > 0) d += `M${a + skew} ${y}H${b + skew}L${b} ${y + WEAVE_ROW + 0.5}H${a}z`;
      x += w;
    }
    return d;
  });
}

export const tileDay: Palette = {
  paper: [246, 241, 249],
  paperLight: WHITE,
  paperDark: [230, 220, 237],
  paperBright: WHITE,
  ink: TILE_BLACK,
  inkSoft: [56, 50, 60],
  inkMuted: [92, 83, 98],
  inkFaint: [142, 131, 148],
  rule: TILE_BLACK,
  line: TILE_BLACK,
  lineAlpha: 0.8,
  risoRed: [190, 20, 20],
  risoRedDark: [176, 16, 24],
  risoBlue: [58, 56, 236],
  risoYellow: [255, 216, 46],
  risoGreen: [6, 116, 62],
  risoPink: [255, 160, 236],
};

export const tileNight: Palette = {
  paper: TILE_BLACK,
  paperLight: [31, 28, 33],
  paperDark: [46, 42, 49],
  paperBright: [62, 57, 66],
  ink: [250, 246, 252],
  inkSoft: [216, 208, 220],
  inkMuted: [170, 160, 176],
  inkFaint: [118, 109, 124],
  rule: [72, 66, 77],
  line: WHITE,
  lineAlpha: 0.34,
  risoRed: [255, 122, 100],
  risoRedDark: [255, 132, 112],
  risoBlue: [164, 230, 255],
  risoYellow: [255, 216, 46],
  risoGreen: [128, 246, 190],
  risoPink: [255, 160, 236],
};

/** Words on a poster, whatever its colour and whichever theme is on. */
export const onPoster = { ink: TILE_BLACK, soft: [44, 38, 46], muted: [62, 54, 64], danger: [128, 0, 24] } as const satisfies Record<string, Rgb>;
