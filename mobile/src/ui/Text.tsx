import { Text as RNText, type TextProps, type TextStyle } from "react-native";
import { font, useTheme } from "./theme";

/** display: page and section titles. title: names in a list. body, small: everything else. */
type Variant = "display" | "title" | "body" | "small";
type Tone = "ink" | "soft" | "muted" | "faint" | "accent" | "onAccent" | "paper" | "danger" | "white";

const ROLES: Record<Variant, { size: number; weight: number; line: number; track: number }> = {
  display: { size: 32, weight: 800, line: 1.08, track: -0.032 },
  title: { size: 16, weight: 700, line: 1.25, track: -0.01 },
  body: { size: 16, weight: 400, line: 1.4, track: 0 },
  small: { size: 14, weight: 400, line: 1.4, track: 0 },
};

interface Props extends TextProps {
  variant?: Variant;
  tone?: Tone;
  size?: number;
  weight?: number;
}

export function Text({ variant = "body", tone = "ink", size, weight, style, children, ...rest }: Props) {
  const t = useTheme();
  const r = ROLES[variant];
  const s = size ?? r.size;
  const base: TextStyle = { fontFamily: font(weight ?? r.weight), fontSize: s, lineHeight: Math.round(s * r.line), letterSpacing: r.track * s, color: tone === "white" ? "#fff" : t.c[tone] };
  return (
    <RNText {...rest} style={[base, style]}>
      {children}
    </RNText>
  );
}
