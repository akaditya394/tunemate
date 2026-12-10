import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { surface } from "./Glass";
import { Text } from "./Text";
import { useTheme } from "./theme";

interface Props {
  label: string;
  onPress: () => void;
  kind?: "primary" | "ghost";
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = "primary", loading, loadingLabel, disabled, icon, style }: Props) {
  const t = useTheme();
  const off = disabled || loading;
  const primary = kind === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={loading && loadingLabel ? loadingLabel : label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={() => {
        if (Platform.OS !== "web") Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        { borderRadius: t.radii.control },
        primary ? { backgroundColor: t.c.red, borderColor: t.night ? t.c.red : t.c.ink, borderWidth: 1.5 } : surface("raised", t),
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
        off && { opacity: 0.6 },
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={primary ? t.c.cream : t.c.ink} /> : icon}
        <Text variant="button" tone={primary ? "cream" : "ink"}>
          {loading && loadingLabel ? loadingLabel : label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, paddingHorizontal: 18, justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
});
