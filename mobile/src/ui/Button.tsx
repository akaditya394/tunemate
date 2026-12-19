import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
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
        primary ? { backgroundColor: t.c.red } : { backgroundColor: t.c.wash },
        pressed && { transform: [{ scale: 0.96 }] },
        off && { opacity: 0.6 },
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={primary ? t.c.vinyl : t.c.ink} /> : icon}
        <Text variant="button" tone={primary ? "dark" : "ink"}>
          {loading && loadingLabel ? loadingLabel : label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, paddingHorizontal: 20, justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
});
