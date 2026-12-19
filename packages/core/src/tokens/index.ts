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

/** Day: the radio in a sunny room, cream with near-black ink. */
export const day: Palette = {
  paper: [250, 244, 230],
  paperLight: [255, 251, 241],
  paperDark: [238, 229, 208],
  paperBright: [255, 255, 255],
  ink: [18, 17, 14],
  inkSoft: [63, 58, 47],
  inkMuted: [102, 94, 77],
  inkFaint: [138, 129, 110],
  rule: [27, 25, 21],
  line: [18, 17, 14],
  lineAlpha: 0.14,
  risoRed: [229, 67, 45],
  risoRedDark: [194, 50, 31],
  risoBlue: [43, 68, 201],
  risoYellow: [245, 213, 71],
  risoGreen: [47, 143, 91],
  risoPink: [240, 143, 176],
};

/** Night (the main look): a warm near-black set with a lit coral needle. */
export const night: Palette = {
  paper: [18, 17, 14],
  paperLight: [31, 29, 23],
  paperDark: [12, 11, 9],
  paperBright: [42, 40, 32],
  ink: [255, 248, 231],
  inkSoft: [216, 207, 186],
  inkMuted: [181, 172, 151],
  inkFaint: [140, 132, 112],
  rule: [42, 40, 32],
  line: [255, 248, 231],
  lineAlpha: 0.1,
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

/** One family (Google Fonts) at four weights; size and weight carry the hierarchy. */
export const fonts = {
  sans: { family: "Familjen Grotesk", weights: [400, 500, 600, 700], italic: false },
} as const;

/** Type roles shared by both apps (px, letter-spacing in em). */
export const type = {
  label: { size: 14, weight: 600 },
  button: { size: 16, weight: 700 },
  headline: { weight: 700, lineHeight: 1, tracking: -0.03 },
  standfirst: { size: 17 },
  body: { size: 16 },
} as const;

/** Corner radii (px). */
export const radii = { card: 20, control: 999, field: 16, art: 6, sheet: 20, pill: 999 } as const;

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
 * Night surfaces, in depths. Solid on purpose (no blur): quick to draw on cheap phones and always readable.
 * Panels are the main surfaces, raised are interactive cards, float is menus/dialogs, nav is the sidebar,
 * bar is pinned mobile bars.
 */
export const glass = {
  panel: { base: night.paperLight, fill: 1, border: 0, blur: 0, saturate: 100, highlight: 0, sheen: 0 },
  raised: { base: night.paperLight, fill: 1, border: 0, blur: 0, saturate: 100, highlight: 0, sheen: 0, hover: { fill: 0.11, border: 0, highlight: 0 } },
  float: { base: night.paperBright, fill: 1, border: 0.08, blur: 0, saturate: 100, highlight: 0, sheen: 0 },
  nav: { base: night.paper, fill: 1, border: 0.08, blur: 0, saturate: 100, highlight: 0, sheen: 0 },
  bar: { base: night.paper, fill: 1, border: 0.1, blur: 0, saturate: 100, highlight: 0, sheen: 0 },
} as const satisfies Record<string, GlassTier>;

/** Motion: one easing for every hover, press and entrance; durations in ms. */
export const motion = {
  easing: [0.22, 1, 0.36, 1] as const,
  fast: 120,
  base: 180,
  entrance: 240,
  reveal: 400,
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
