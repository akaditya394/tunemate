import { Text as RNText, type TextProps, type TextStyle } from "react-native";
import { type as roles } from "@tunemate/core/tokens";
import { font, useTheme } from "./theme";

type Variant = "kicker" | "label" | "button" | "headline" | "standfirst" | "body" | "small" | "mono" | "hand";
type Tone = "ink" | "soft" | "muted" | "faint" | "red" | "cream" | "paper" | "dark";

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
    dark: t.c.vinyl,
  }[tone ?? (variant === "standfirst" ? "soft" : variant === "label" || variant === "kicker" ? "muted" : "ink")];

  const base: TextStyle = (() => {
    switch (variant) {
      case "kicker":
      case "label":
      case "button": {
        const r = variant === "button" ? roles.button : roles.label;
        const s = size ?? r.size;
        return { fontFamily: font(weight ?? r.weight), fontSize: s, lineHeight: Math.round(s * 1.3) };
      }
      case "headline": {
        const s = size ?? 36;
        return { fontFamily: font(roles.headline.weight), fontSize: s, lineHeight: Math.round(s * 1.1), letterSpacing: roles.headline.tracking * s };
      }
      case "standfirst":
        return { fontFamily: font(weight), fontSize: size ?? roles.standfirst.size, lineHeight: Math.round((size ?? roles.standfirst.size) * 1.35) };
      case "mono":
        return { fontFamily: font(weight ?? 500), fontSize: size ?? 14, fontVariant: ["tabular-nums"] };
      case "hand":
        return { fontFamily: font(weight ?? 600), fontSize: size ?? 16 };
      case "small":
        return { fontFamily: font(weight), fontSize: size ?? 14, lineHeight: Math.round((size ?? 14) * 1.4) };
      default:
        return { fontFamily: font(weight), fontSize: size ?? roles.body.size, lineHeight: Math.round((size ?? roles.body.size) * 1.4) };
    }
  })();

  return (
    <RNText {...rest} style={[base, { color }, style]}>
      {children}
    </RNText>
  );
}
