import { Text as RNText, useWindowDimensions, type TextProps, type TextStyle } from "react-native";
import { font, MAST, useTheme } from "./theme";

/** display: page and section titles, in wide heavy capitals. title: names in a list. body, small: everything else. */
type Variant = "display" | "title" | "body" | "small";
type Tone = "ink" | "soft" | "muted" | "faint" | "accent" | "onAccent" | "paper" | "danger" | "white";

const ROLES: Record<Variant, { size: number; weight: number; line: number; track: number }> = {
  display: { size: 28, weight: 900, line: 1.04, track: -0.01 },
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

/** About how wide one capital is, as a share of the size. */
const CAP = 0.93;

export function Text({ variant = "body", tone, size, weight, room, style, children, ...rest }: Props) {
  const t = useTheme();
  const page = useWindowDimensions().width - 40;
  const r = ROLES[variant];
  let s = size ?? r.size;
  const mast = variant === "display";
  if (mast) {
    const words = (Array.isArray(children) ? children : [children]).filter((c) => typeof c === "string" || typeof c === "number").join("").split(/[\s-]+/);
    s = Math.min(s, Math.floor((room ?? page) / (Math.max(1, ...words.map((w) => w.length)) * CAP)));
  }
  const color = tone ?? (mast ? "accent" : "ink");
  const base: TextStyle = {
    fontFamily: mast ? MAST : font(weight ?? r.weight),
    fontSize: s,
    lineHeight: Math.round(s * r.line),
    letterSpacing: r.track * s,
    color: color === "white" ? "#fff" : t.c[color],
    ...(mast ? { textTransform: "uppercase" } : null),
  };
  return (
    <RNText {...rest} style={[base, style]}>
      {children}
    </RNText>
  );
}
