/**
 * Shared design-token types, depth, and helpers. The colours themselves are in ./stage.
 *
 * Web: tailwind.config.ts turns them into CSS variables and Tailwind theme values.
 * Android: mobile/src/ui/theme.ts reads the same objects for React Native styles.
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

/** "r g b" for CSS variables. */
export const channels = (c: Rgb) => c.join(" ");
/** rgba() string for React Native and plain CSS. */
export const rgba = (c: Rgb, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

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
