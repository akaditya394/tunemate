/** Buttons, icon buttons and chips: square, solid colour or a hard outline. */
import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "./Text";
import { useTheme } from "./theme";

const tick = () => {
  if (Platform.OS !== "web") Haptics.selectionAsync();
};

interface Props {
  label: string;
  onPress: () => void;
  kind?: "primary" | "ghost" | "danger";
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = "primary", loading, loadingLabel, disabled, icon, style }: Props) {
  const t = useTheme();
  const off = disabled || loading;
  const look = { primary: { bg: t.c.accent, edge: t.c.accent, tone: "onAccent", fg: t.c.onAccent }, ghost: { bg: "transparent", edge: t.c.ink, tone: "ink", fg: t.c.ink }, danger: { bg: t.c.dangerWash, edge: "transparent", tone: "danger", fg: t.c.danger } } as const;
  const { bg, edge, tone, fg } = look[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={loading && loadingLabel ? loadingLabel : label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={() => (tick(), onPress())}
      style={({ pressed }) => [styles.base, { backgroundColor: bg, borderColor: edge }, pressed && styles.pressed, off && styles.off, style]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={fg} /> : icon}
        <Text variant="title" tone={tone} numberOfLines={1} maxFontSizeMultiplier={1.2} adjustsFontSizeToFit minimumFontScale={0.75}>
          {loading && loadingLabel ? loadingLabel : label}
        </Text>
      </View>
    </Pressable>
  );
}

const ICONS = {
  back: "M15 5.500L8.500 12l6.500 6.500",
  next: "M9 5.500l6.500 6.500L9 18.500",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  check: "M5 12.500l4.500 4.500L19 7.500",
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill="none" stroke={color ?? t.c.ink} strokeWidth={name === "more" ? 3 : 2.2} strokeLinecap="square" strokeLinejoin="miter" />
    </Svg>
  );
}

/** `plain` leaves out the fill, for icons beside each other in a list. */
export function IconButton({ name, label, onPress, disabled, plain, size = 40 }: { name: IconName; label: string; onPress: () => void; disabled?: boolean; plain?: boolean; size?: number }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={() => (tick(), onPress())}
      style={({ pressed }) => [styles.icon, { width: size, height: size, backgroundColor: plain && !pressed ? "transparent" : t.c.wash }, disabled && { opacity: 0.35 }, pressed && styles.pressed]}
    >
      <Icon name={name} size={size * 0.55} />
    </Pressable>
  );
}

/** A filter or a tag. With `on` it's a choice; without onPress it's just a label. */
export function Chip({ label, on, role = "button", onPress, count, a11y }: { label: string; on?: boolean; role?: "button" | "radio"; onPress?: () => void; count?: string; a11y?: string }) {
  const t = useTheme();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? role : "text"}
      accessibilityLabel={a11y ?? label}
      accessibilityState={onPress ? (role === "radio" ? { checked: !!on } : { selected: !!on }) : undefined}
      hitSlop={{ top: 5, bottom: 5 }}
      onPress={() => (tick(), onPress?.())}
      style={({ pressed }) => [styles.chip, { backgroundColor: on ? t.c.accent : "transparent", borderColor: on ? t.c.accent : t.c.line }, pressed && styles.pressed]}
    >
      {count ? (
        <Text variant="title" size={14}>
          {count}
        </Text>
      ) : null}
      <Text variant="small" weight={600} tone={on ? "onAccent" : "ink"} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, paddingHorizontal: 16, justifyContent: "center", borderWidth: 2 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  pressed: { transform: [{ scale: 0.96 }] },
  off: { opacity: 0.5 },
  icon: { alignItems: "center", justifyContent: "center" },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 38, paddingHorizontal: 13, borderWidth: 2 },
});
