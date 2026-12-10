/**
 * Frosted glass at night (fill, hairline border, top highlight from the glass tokens), printed paper by day.
 * Real backdrop blur is used where glass floats over moving content (the tab bar, see TabBar.tsx). Cards inside
 * a scroll view use the tinted fill alone: over the pitch-black page there is little behind them to blur.
 */
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { glass, type GlassTier } from "@tunemate/core/tokens";
import { useTheme, type Theme } from "./theme";

export type Tier = keyof typeof glass;

/** Fill and border for a tier, or the day theme's printed card. */
export function surface(tier: Tier, t: Theme): ViewStyle {
  if (!t.night) return { backgroundColor: t.c.paperLight, borderColor: t.c.line, borderWidth: 1.5 };
  const g: GlassTier = glass[tier];
  const base = g.base ?? [255, 255, 255];
  return { backgroundColor: `rgba(${base.join(",")},${g.fill})`, borderColor: `rgba(255,255,255,${g.border})`, borderWidth: 1 };
}

/** The 1px inset light along a glass edge. */
export function Highlight({ tier }: { tier: Tier }) {
  const t = useTheme();
  if (!t.night) return null;
  return <View pointerEvents="none" style={[styles.highlight, { backgroundColor: `rgba(255,255,255,${glass[tier].highlight})` }]} />;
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
      <Highlight tier={tier} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  highlight: { position: "absolute", top: 0, left: 0, right: 0, height: 1 },
});
