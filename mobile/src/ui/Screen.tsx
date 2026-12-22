/** A tab or stack page: safe areas, pull to refresh, the title, and the light behind it. */
import { router, type Href } from "expo-router";
import { useRef, type ReactNode, type RefObject } from "react";
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Rgb } from "@tunemate/core/tokens";
import { rooms, type Room } from "@tunemate/core/tokens/stage";
import { IconButton } from "./Button";
import { Light } from "./Light";
import { ProfileButton } from "./ProfileButton";
import { Text } from "./Text";
import { useTheme } from "./theme";

export const TAB_BAR_SPACE = 88;

/** Back to the last page, or to `to` when this one was opened from a link. */
export const goBack = (to: Href = "/") => (router.canGoBack() ? router.back() : router.replace(to));

interface Props {
  title?: string;
  standfirst?: string;
  /** Whose light it is when there's no artwork. */
  room?: Room;
  glow?: Rgb;
  /** Covers that light the page from the left and the right. */
  light?: (string | null | undefined)[];
  reach?: number;
  /** A main tab: the title sits beside your picture, and the page leaves room for the tab bar. */
  tab?: boolean;
  /** What the back button falls back to on pages that aren't tabs; `false` hides it. */
  back?: Href | false;
  right?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroller?: RefObject<ScrollViewInstance | null>;
  children: ReactNode;
}

export function Screen({ title, standfirst, room = "people", glow, light = [], reach = 440, tab, back = "/", right, refreshing, onRefresh, scroller, children }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const own = useRef<ScrollViewInstance>(null);
  const lit = light.filter(Boolean) as string[];
  return (
    <View style={[styles.fill, { backgroundColor: t.c.paper }]}>
      <ScrollView
        ref={scroller ?? own}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: (tab ? TAB_BAR_SPACE : 32) + insets.bottom, paddingHorizontal: 20, gap: 28 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={t.c.ink} colors={[t.c.ink]} progressBackgroundColor={t.c.raised} /> : undefined}
        keyboardShouldPersistTaps="handled"
      >
        <Light left={lit[0]} right={lit[1]} glow={glow ?? rooms[room]} height={reach + insets.top} />
        <View style={styles.top}>
          <View style={styles.bar}>
            {tab ? (
              <Text variant="display" size={30} style={styles.fill} numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
            ) : back === false ? (
              <View />
            ) : (
              <IconButton name="back" label="Back" onPress={() => goBack(back)} />
            )}
            <View style={styles.right}>
              {right}
              {tab ? <ProfileButton /> : null}
            </View>
          </View>
          {title && !tab ? (
            <Text variant="display" size={36} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {standfirst ? (
            <Text size={17} tone="soft" style={styles.stand}>
              {standfirst}
            </Text>
          ) : null}
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { gap: 12 },
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, minHeight: 44 },
  right: { flexDirection: "row", alignItems: "center", gap: 10 },
  stand: { marginTop: -2, maxWidth: 520 },
});
