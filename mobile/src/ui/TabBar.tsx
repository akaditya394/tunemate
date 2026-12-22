/** The tab bar: the website's five places, as icon and label at thumb height. The one you're in shows its colour (SECTION is in tab order). */
import * as Haptics from "expo-haptics";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Text } from "./Text";
import { useTheme } from "./theme";

const ICONS: Record<string, string> = {
  index: "M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.6-3.300 3.200-5 6.500-5s5.900 1.700 6.500 5M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.900c1.900.8 3.100 2.300 3.500 4.600",
  community: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.800 8.200l-2.200 5.400-5.400 2.200 2.200-5.400z",
  crate: "M4 6.500h11M4 11.500h11M4 16.500h6M18 17.500V8l3 1.500M18 17.500a2.200 2.200 0 1 1-4.400 0 2.200 2.200 0 0 1 4.400 0z",
  taste: "M5 20v-6M10 20V5M15 20v-9M20 20V8",
  chats: "M4 5.500h16v11h-9L6.500 20v-3.500H4z",
};

export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme(state.index);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom, backgroundColor: t.c.paper, borderTopColor: t.c.line }]}>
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
            style={({ pressed }) => [styles.tab, focused && { backgroundColor: t.c.accent }, pressed && { transform: [{ scale: 0.94 }] }]}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24">
              <Path d={ICONS[route.name] ?? ""} fill="none" stroke={focused ? t.c.onAccent : t.c.ink} strokeWidth={focused ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text variant="small" size={12} weight={focused ? 700 : 500} tone={focused ? "onAccent" : "ink"} numberOfLines={1} maxFontSizeMultiplier={1.1}>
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
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 10, elevation: 10, flexDirection: "row", borderTopWidth: 1 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 58, gap: 3 },
});
