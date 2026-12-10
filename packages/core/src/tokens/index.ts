/**
 * TuneMate design tokens: the single source for colour, type, shape, depth, glass and motion.
 *
 * Web: tailwind.config.ts turns these into CSS variables and Tailwind theme values.
 * Android: mobile/src/ui/theme.ts reads the same objects for React Native styles.
 * Change a value here and both apps follow (the app picks it up in its next OTA update).
 *
 * Colours are RGB channel triples so the web can keep Tailwind's `/alpha` modifiers.
 */

export type Rgb = readonly [number, number, number];
export type ThemeName = "day" | "night";

export interface Palette {
  paper: Rgb;
  paperLight: Rgb;
  paperDark: Rgb;
  paperBright: Rgb;
  ink: Rgb;
  inkSoft: Rgb;
  inkMuted: Rgb;
  inkFaint: Rgb;
  /** Hard offset shadows and dashed rules. */
  rule: Rgb;
  /** Border colour, and the alpha it is drawn at (hairline white at night). */
  line: Rgb;
  lineAlpha: number;
  risoRed: Rgb;
  risoRedDark: Rgb;
  risoBlue: Rgb;
  risoYellow: Rgb;
  risoGreen: Rgb;
  risoPink: Rgb;
}

/** Day: warm paper and soot ink. */
export const day: Palette = {
  paper: [242, 236, 224],
  paperLight: [250, 246, 238],
  paperDark: [228, 220, 203],
  paperBright: [255, 255, 255],
  ink: [27, 25, 21],
  inkSoft: [58, 54, 47],
  inkMuted: [111, 103, 91],
  inkFaint: [163, 154, 139],
  rule: [27, 25, 21],
  line: [27, 25, 21],
  lineAlpha: 1,
  risoRed: [229, 67, 45],
  risoRedDark: [194, 50, 31],
  risoBlue: [43, 68, 201],
  risoYellow: [245, 213, 71],
  risoGreen: [47, 143, 91],
  risoPink: [240, 143, 176],
};

/** Night: the same zine printed on pitch-black stock. */
export const night: Palette = {
  paper: [0, 0, 0],
  paperLight: [17, 17, 17],
  paperDark: [10, 10, 10],
  paperBright: [28, 28, 28],
  ink: [255, 255, 255],
  inkSoft: [212, 212, 212],
  inkMuted: [150, 150, 150],
  inkFaint: [118, 118, 118],
  rule: [38, 38, 38],
  line: [255, 255, 255],
  lineAlpha: 0.12,
  risoRed: [242, 92, 70],
  risoRedDark: [255, 140, 118],
  risoBlue: [128, 146, 255],
  risoYellow: [245, 213, 71],
  risoGreen: [92, 196, 138],
  risoPink: [244, 160, 190],
};

export const palettes: Record<ThemeName, Palette> = { day, night };

/** Colours that never change with the theme. */
export const fixed = {
  cream: "#faf6ee",
  /** Records and overlays stay black in both themes. */
  vinyl: "#1b1915",
  /** Text selection highlight. */
  selection: "#f5d547",
} as const;

/** Font families (Google Fonts) and the weights each app loads. */
export const fonts = {
  display: { family: "Anton", weights: [400], italic: false },
  sans: { family: "IBM Plex Sans", weights: [400, 500, 600, 700], italic: false },
  mono: { family: "IBM Plex Mono", weights: [400, 500, 600], italic: false },
  serif: { family: "Newsreader", weights: [400], italic: true },
  hand: { family: "Caveat", weights: [500, 700], italic: false },
} as const;

/** Editorial type roles shared by both apps (px, letter-spacing in em). */
export const type = {
  kicker: { font: "mono", size: 11, weight: 600, tracking: 0.22, upper: true },
  label: { font: "mono", size: 11, weight: 600, tracking: 0.14, upper: true },
  button: { font: "mono", size: 12, weight: 600, tracking: 0.08, upper: true },
  headline: { font: "display", lineHeight: 0.92, tracking: 0.01, upper: true },
  standfirst: { font: "serif", size: 18, italic: true },
  body: { font: "sans", size: 15 },
} as const;

/** Corner radii (px). */
export const radii = { card: 6, control: 4, art: 3, sheet: 4, pill: 999 } as const;

/** Spacing scale (px), matching Tailwind's 4px grid. */
export const space = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

export interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: Rgb;
  alpha: number;
  inset?: boolean;
}

/** Soft depth for raised cards and artwork. */
export const shadows = {
  lift: [{ x: 0, y: 18, blur: 40, spread: -22, color: [0, 0, 0], alpha: 0.55 }],
  art: [
    { x: 0, y: 24, blur: 48, spread: -24, color: [0, 0, 0], alpha: 0.7 },
    { x: 0, y: 2, blur: 6, spread: -2, color: [0, 0, 0], alpha: 0.35 },
  ],
} as const satisfies Record<string, readonly ShadowLayer[]>;

export function shadowCss(layers: readonly ShadowLayer[]): string {
  return layers
    .map((l) => `${l.inset ? "inset " : ""}${l.x}${l.x ? "px" : ""} ${l.y}px ${l.blur}px ${l.spread ? `${l.spread}px ` : ""}rgb(${l.color.join(" ")} / ${l.alpha})`)
    .join(", ");
}

export interface GlassTier {
  /** Fill colour (white for panels, a dark tint for layers that sit over content). Defaults to white. */
  base?: Rgb;
  /** Fill alpha over what is behind. */
  fill: number;
  /** White border alpha. */
  border: number;
  /** Backdrop blur radius (px). */
  blur: number;
  /** Inset top highlight alpha. */
  highlight: number;
  /** Diagonal sheen alpha (top-left to transparent). */
  sheen: number;
  /** Backdrop saturation boost (%). */
  saturate: number;
  /** Hover state for interactive tiers. */
  hover?: { fill: number; border: number; highlight: number };
}

/**
 * Night-mode frosted glass in depths. Panels are the main surfaces, raised are interactive cards,
 * float is menus/dialogs, nav is the sidebar, bar is pinned mobile bars.
 */
export const glass = {
  panel: { fill: 0.06, border: 0.17, blur: 28, saturate: 160, highlight: 0.12, sheen: 0.075 },
  raised: { fill: 0.07, border: 0.15, blur: 20, saturate: 160, highlight: 0.1, sheen: 0.06, hover: { fill: 0.1, border: 0.26, highlight: 0.16 } },
  float: { base: [26, 26, 26], fill: 0.55, border: 0.2, blur: 30, saturate: 180, highlight: 0.14, sheen: 0.1 },
  nav: { fill: 0.04, border: 0.14, blur: 30, saturate: 160, highlight: 0.05, sheen: 0.06 },
  bar: { base: [12, 12, 12], fill: 0.5, border: 0.14, blur: 28, saturate: 180, highlight: 0.08, sheen: 0.05 },
} as const satisfies Record<string, GlassTier>;

/** Ambient light behind night glass: soft pools of riso ink (alpha), placed as % of the screen. */
export const ambient = [
  { color: night.risoRed, alpha: 0.13, x: 4, y: -8 },
  { color: night.risoBlue, alpha: 0.11, x: 104, y: 34 },
  { color: night.risoYellow, alpha: 0.07, x: 28, y: 112 },
  { color: night.risoGreen, alpha: 0.06, x: 78, y: 92 },
] as const;

/** Motion: one easing for every hover, press and entrance; durations in ms. */
export const motion = {
  easing: [0.22, 1, 0.36, 1] as const,
  fast: 200,
  base: 250,
  entrance: 450,
  reveal: 700,
} as const;

/** "r g b" for CSS variables. */
export const channels = (c: Rgb) => c.join(" ");
/** rgba() string for React Native and plain CSS. */
export const rgba = (c: Rgb, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

/** CSS custom properties for the night glass tiers: --g-<tier>-bg / -border / -blur / -sat / -hi / -sheen. */
export function glassVars(): Record<string, string> {
  const out: Record<string, string> = {};
  const white: Rgb = [255, 255, 255];
  for (const [name, t] of Object.entries(glass) as [string, GlassTier][]) {
    out[`--g-${name}-bg`] = `rgb(${channels(t.base ?? white)} / ${t.fill})`;
    out[`--g-${name}-border`] = `rgb(255 255 255 / ${t.border})`;
    out[`--g-${name}-blur`] = `${t.blur}px`;
    out[`--g-${name}-sat`] = `${t.saturate}%`;
    out[`--g-${name}-hi`] = `rgb(255 255 255 / ${t.highlight})`;
    out[`--g-${name}-sheen`] = `rgb(255 255 255 / ${t.sheen})`;
    if (t.hover) {
      out[`--g-${name}-hover-bg`] = `rgb(255 255 255 / ${t.hover.fill})`;
      out[`--g-${name}-hover-border`] = `rgb(255 255 255 / ${t.hover.border})`;
      out[`--g-${name}-hover-hi`] = `rgb(255 255 255 / ${t.hover.highlight})`;
    }
  }
  return out;
}

/** CSS custom properties for one palette (names match the web stylesheet). */
export function paletteVars(p: Palette): Record<string, string> {
  return {
    "--paper": channels(p.paper),
    "--paper-light": channels(p.paperLight),
    "--paper-dark": channels(p.paperDark),
    "--paper-bright": channels(p.paperBright),
    "--ink": channels(p.ink),
    "--ink-soft": channels(p.inkSoft),
    "--ink-muted": channels(p.inkMuted),
    "--ink-faint": channels(p.inkFaint),
    "--rule": channels(p.rule),
    "--line": channels(p.line),
    "--line-a": String(p.lineAlpha),
    "--riso-red": channels(p.risoRed),
    "--riso-red-dark": channels(p.risoRedDark),
    "--riso-blue": channels(p.risoBlue),
    "--riso-yellow": channels(p.risoYellow),
    "--riso-green": channels(p.risoGreen),
    "--riso-pink": channels(p.risoPink),
  };
}
