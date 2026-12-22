import { Text as RNText, useWindowDimensions, type TextProps, type TextStyle } from "react-native";
import { font, MAST, useTheme } from "./theme";

/** display: page and section titles, in narrow heavy capitals. title: names in a list. body, small: everything else. */
type Variant = "display" | "title" | "body" | "small";
type Tone = "ink" | "soft" | "muted" | "faint" | "accent" | "onAccent" | "paper" | "danger" | "white";

const ROLES: Record<Variant, { size: number; weight: number; line: number; track: number }> = {
  display: { size: 38, weight: 900, line: 1.04, track: 0 },
  title: { size: 16, weight: 700, line: 1.25, track: -0.01 },
  body: { size: 16, weight: 400, line: 1.4, track: 0 },
  small: { size: 14, weight: 400, line: 1.4, track: 0 },
};

interface Props extends TextProps {
  variant?: Variant;
  tone?: Tone;
  size?: number;
  weight?: number;
  /** Width a headline has to itself, when that's less than the page: its longest word is made to fit. */
  room?: number;
}

/** Headlines are big already, so they follow the phone's text size only this far. */
const MAST_SCALE = 1.15;

/** About how wide a word is in the headline face, as a share of its size. */
const wide = (word: string) => [...word.toUpperCase()].reduce((n, c) => n + (c === "M" || c === "W" ? 0.76 : c === "N" || c === "%" ? 0.6 : c.codePointAt(0)! > 0x24f ? 0.7 : 0.5), 0);

export function Text({ variant = "body", tone, size, weight, room, style, children, ...rest }: Props) {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const r = ROLES[variant];
  let s = size ?? r.size;
  const mast = variant === "display";
  if (mast) {
    const words = (Array.isArray(children) ? children : [children]).filter((c) => typeof c === "string" || typeof c === "number").join("").split(/[\s-]+/);
    s = Math.min(s, Math.floor((room ?? width - 40) / (Math.max(1, Math.min(fontScale, MAST_SCALE)) * Math.max(0.5, ...words.map(wide)))));
  }
  const color = tone ?? "ink";
  const base: TextStyle = {
    fontFamily: mast ? MAST : font(weight ?? r.weight),
    fontSize: s,
    lineHeight: Math.round(s * r.line),
    letterSpacing: r.track * s,
    color: color === "white" ? "#fff" : t.c[color],
    ...(mast ? { textTransform: "uppercase" } : null),
  };
  return (
    <RNText maxFontSizeMultiplier={mast ? MAST_SCALE : undefined} {...rest} style={[base, style]}>
      {children}
    </RNText>
  );
}
