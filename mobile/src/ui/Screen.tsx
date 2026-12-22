/** A tab or stack page: the bar, the page's picture printed right under it, the title, and pull to refresh. */
import { router, type Href } from "expo-router";
import { useRef, type ReactNode, type RefObject } from "react";
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "./Button";
import { Logo } from "./Logo";
import { Print } from "./Print";
import { ProfileButton } from "./ProfileButton";
import { Text } from "./Text";
import { useTheme } from "./theme";

export const TAB_BAR_SPACE = 88;
const BAND = 158;

/** Back to the last page, or to `to` when this one was opened from a link. */
export const goBack = (to: Href = "/") => (router.canGoBack() ? router.back() : router.replace(to));

/** The solid strip at the top of every page, with one hard edge. */
export function TopBar({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingTop: insets.top + 6, backgroundColor: t.c.paper, borderBottomColor: t.c.accent }]}>{children}</View>;
}

interface Props {
  title?: string;
  standfirst?: string;
  /** Covers printed across the top: one fills it, more are spliced. */
  art?: (string | null | undefined)[];
  /** A main tab: the logo and your picture are in the bar, and the page leaves room for the tab bar. */
  tab?: boolean;
  /** What the back button falls back to on pages that aren't tabs; `false` hides it. */
  back?: Href | false;
  right?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroller?: RefObject<ScrollViewInstance | null>;
  children: ReactNode;
}

export function Screen({ title, standfirst, art = [], tab, back = "/", right, refreshing, onRefresh, scroller, children }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const own = useRef<ScrollViewInstance>(null);
  return (
    <View style={[styles.fill, { backgroundColor: t.c.paper }]}>
      <TopBar>
        {tab ? <Logo /> : back === false ? <View /> : <IconButton name="back" label="Back" onPress={() => goBack(back)} />}
        <View style={styles.right}>
          {right}
          {tab ? <ProfileButton /> : null}
        </View>
      </TopBar>
      <ScrollView
        ref={scroller ?? own}
        contentContainerStyle={{ paddingBottom: (tab ? TAB_BAR_SPACE : 32) + insets.bottom, paddingHorizontal: 20, gap: 28 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={t.c.accent} colors={[t.c.accent]} progressBackgroundColor={t.c.raised} /> : undefined}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.top}>
          {art.some(Boolean) ? (
            <View style={[styles.band, { borderBottomColor: t.c.accent }]}>
              <Print art={art} width={width} height={BAND} />
            </View>
          ) : null}
          {title ? (
            <Text variant="display" size={38} accessibilityRole="header" style={styles.title}>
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
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 6, minHeight: 54, borderBottomWidth: 2, zIndex: 2 },
  right: { flexDirection: "row", alignItems: "center", gap: 10 },
  top: { gap: 10 },
  band: { height: BAND + 2, marginHorizontal: -20, borderBottomWidth: 2 },
  title: { marginTop: 14 },
  stand: { maxWidth: 520 },
});
