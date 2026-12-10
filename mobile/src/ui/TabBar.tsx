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
  // iOS and web blur what scrolls underneath. Android has no backdrop blur, and the bar tier's half-clear fill
  // would let the page's text show through the labels, so there the glass is near-solid.
  const android = Platform.OS === "android";
  const blur = t.night && !android;
  const solid = t.night && android ? { backgroundColor: "rgba(12,12,12,0.96)" } : null;
  return (
    <>
      {/* The phone's own back/home bar is see-through edge to edge: give it the page colour so nothing scrolls behind it. */}
      {insets.bottom > 0 && <View pointerEvents="none" style={[styles.sysBar, { height: insets.bottom, backgroundColor: t.c.paper }]} />}
      <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
        <View style={[styles.bar, { borderRadius: t.radii.card + 6 }, surface("bar", t), solid]}>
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
    </>
  );
}

const styles = StyleSheet.create({
  // Android's native screen views draw over later siblings unless these are lifted: without it the page covered the bar.
  sysBar: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 10, elevation: 10 },
  wrap: { position: "absolute", left: 12, right: 12, zIndex: 10, elevation: 10 },
  bar: { flexDirection: "row", overflow: "hidden", paddingVertical: 6 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10, gap: 6 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
