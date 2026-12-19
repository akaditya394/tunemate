/** The tab bar: the website's five places, as icon and label at thumb height. */
import * as Haptics from "expo-haptics";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Text } from "./Text";
import { useTheme } from "./theme";

const ICONS: Record<string, string> = {
  index: "M3 20c1-3.6 3.2-5 6-5s5 1.4 6 5M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M16 5a3.5 3.5 0 0 1 0 6.5M18 15.3c1.6.8 2.600 2.300 3 4.700",
  community: "M3 6h18v12H3zM8 11.5h.01M16 11.5h.01M8.500 18l1.500-2.500h4l1.500 2.500",
  crate: "M4 10h16v9H4zM6 7h12M8 4h8",
  taste: "M5 19v-6M10 19V5M15 19v-9M20 19v-4",
  chats: "M4 5h16v11H10l-5 4v-4H4z",
};

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8), backgroundColor: t.c.paper, borderTopColor: t.c.line }]}>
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
            style={({ pressed }) => [styles.tab, pressed && { transform: [{ scale: 0.94 }] }]}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path d={ICONS[route.name] ?? ""} fill="none" stroke={focused ? t.c.red : t.c.inkMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text variant="label" size={12} tone={focused ? "ink" : "muted"} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Android's native screen views draw over later siblings unless this is lifted: without it the page covered the bar.
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 10, elevation: 10, flexDirection: "row", borderTopWidth: 1, paddingTop: 8, paddingHorizontal: 6 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 48, gap: 3 },
});
