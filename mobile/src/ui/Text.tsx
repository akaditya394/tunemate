import { Text as RNText, type TextProps, type TextStyle } from "react-native";
import { type as roles } from "@tunemate/core/tokens";
import { font, useTheme } from "./theme";

type Variant = "kicker" | "label" | "button" | "headline" | "standfirst" | "body" | "small" | "mono" | "hand";
type Tone = "ink" | "soft" | "muted" | "faint" | "red" | "cream" | "paper";

interface Props extends TextProps {
  variant?: Variant;
  tone?: Tone;
  /** Font size override (headline sizes vary by place, as on the web). */
  size?: number;
  weight?: number;
}

export function Text({ variant = "body", tone, size, weight, style, children, ...rest }: Props) {
  const t = useTheme();
  const color = {
    ink: t.c.ink,
    soft: t.c.inkSoft,
    muted: t.c.inkMuted,
    faint: t.c.inkFaint,
    red: t.c.red,
    cream: t.c.cream,
    paper: t.c.paper,
  }[tone ?? (variant === "kicker" ? "red" : variant === "standfirst" ? "soft" : variant === "label" ? "muted" : "ink")];

  const base: TextStyle = (() => {
    switch (variant) {
      case "kicker":
      case "label":
      case "button": {
        const r = roles[variant];
        const s = size ?? r.size;
        return { fontFamily: font("mono", weight ?? r.weight), fontSize: s, letterSpacing: r.tracking * s, textTransform: "uppercase" };
      }
      case "headline": {
        const s = size ?? 44;
        return { fontFamily: font("display"), fontSize: s, lineHeight: Math.round(s * 1.02), letterSpacing: roles.headline.tracking * s, textTransform: "uppercase" };
      }
      case "standfirst":
        return { fontFamily: font("serif"), fontSize: size ?? roles.standfirst.size, lineHeight: Math.round((size ?? roles.standfirst.size) * 1.3) };
      case "mono":
        return { fontFamily: font("mono", weight ?? 500), fontSize: size ?? 12 };
      case "hand":
        return { fontFamily: font("hand", weight ?? 700), fontSize: size ?? 22 };
      case "small":
        return { fontFamily: font("sans", weight ?? 400), fontSize: size ?? 13, lineHeight: Math.round((size ?? 13) * 1.4) };
      default:
        return { fontFamily: font("sans", weight ?? 400), fontSize: size ?? roles.body.size, lineHeight: Math.round((size ?? roles.body.size) * 1.45) };
    }
  })();

  return (
    <RNText {...rest} style={[base, { color }, style]}>
      {children}
    </RNText>
  );
}
