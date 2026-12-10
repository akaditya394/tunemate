/** The floating glass tab bar: the website's sidebar contents, at thumb height. */
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Highlight, surface } from "./Glass";
import { Text } from "./Text";
import { useTheme } from "./theme";

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // iOS and web blur what scrolls underneath; Android draws the bar tier's tinted fill.
  const blur = t.night && Platform.OS !== "android";
  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
      <View style={[styles.bar, { borderRadius: t.radii.card + 6 }, surface("bar", t)]}>
        {blur && <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />}
        <Highlight tier="bar" />
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const label = (descriptors[route.key]!.options.title ?? route.name) as string;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) {
                  if (Platform.OS !== "web") Haptics.selectionAsync();
                  navigateToTab(route.key);
                }
              }}
              style={styles.tab}
            >
              <Text variant="label" size={10} tone={focused ? "ink" : "muted"} numberOfLines={1}>
                {label}
              </Text>
              <View style={[styles.dot, { backgroundColor: focused ? t.c.red : "transparent" }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 12, right: 12 },
  bar: { flexDirection: "row", overflow: "hidden", paddingVertical: 6 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, gap: 6 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
