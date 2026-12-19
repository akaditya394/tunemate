/** Solid panels in a few depths (values from the tokens). No blur: quick to draw on any phone. */
import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { glass, type GlassTier } from "@tunemate/core/tokens";
import { useTheme, type Theme } from "./theme";

export type Tier = keyof typeof glass;

/** Fill and border for a tier, or the day theme's printed card. */
export function surface(tier: Tier, t: Theme): ViewStyle {
  if (!t.night) return { backgroundColor: t.c.paperLight, borderColor: t.c.line, borderWidth: 1 };
  const g: GlassTier = glass[tier];
  const base = g.base ?? [255, 255, 255];
  return { backgroundColor: `rgba(${base.join(",")},${g.fill})`, borderColor: `rgba(255,255,255,${g.border})`, borderWidth: g.border ? 1 : 0 };
}

interface Props {
  tier?: Tier;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

export function Glass({ tier = "panel", style, children }: Props) {
  const t = useTheme();
  return (
    <View style={[{ borderRadius: t.radii.card, overflow: "hidden" }, surface(tier, t), style]}>
      {children}
    </View>
  );
}
