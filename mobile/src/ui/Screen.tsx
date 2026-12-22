/** A tab or stack page: the bar, then a poster with the page's covers and title in its colours, the content, and pull to refresh. */
import { router, type Href } from "expo-router";
import { useRef, type ReactNode, type RefObject } from "react";
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "./Button";
import { Logo } from "./Logo";
import { ProfileButton } from "./ProfileButton";
import { Text } from "./Text";
import { SECTION, useTheme } from "./theme";
import { Pair, Poster, Wall } from "./Wall";

export const TAB_BAR_SPACE = 88;

/** Back to the last page, or to `to` when this one was opened from a link. */
export const goBack = (to: Href = "/") => (router.canGoBack() ? router.back() : router.replace(to));

/** The solid strip at the top of every page, with one hard edge. */
export function TopBar({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingTop: insets.top + 6, backgroundColor: t.c.paper, borderBottomColor: t.c.line }]}>{children}</View>;
}

interface Props {
  title?: string;
  standfirst?: string;
  /** Which part of the app this is, for the accent. */
  section?: number;
  /** The poster's own pair, when it's about someone or something. */
  pair?: number;
  /** What the poster's pattern grows from: an id where there is one. */
  seed?: string;
  /** More for the poster, under the title. With neither, there's no poster. */
  hero?: ReactNode;
  /** Up to two covers for the top of the poster. */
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

export function Screen({ section = SECTION.people, ...props }: Props) {
  return (
    <Pair pair={section}>
      <Page {...props} section={section} />
    </Pair>
  );
}

function Page({ title, standfirst, art, section, pair = section, seed = title ?? "tunemate", hero, tab, back = "/", right, refreshing, onRefresh, scroller, children }: Props & { section: number }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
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
        {title || hero ? (
          <Poster pair={pair} style={styles.poster}>
            <Wall art={art} seed={seed} />
            <View style={styles.words}>
              {title ? (
                <Text variant="display" size={50} accessibilityRole="header">
                  {title}
                </Text>
              ) : null}
              {standfirst ? (
                <Text size={17} tone="soft" style={styles.stand}>
                  {standfirst}
                </Text>
              ) : null}
              {hero}
            </View>
          </Poster>
        ) : null}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 6, minHeight: 54, borderBottomWidth: 1, zIndex: 2 },
  right: { flexDirection: "row", alignItems: "center", gap: 10 },
  poster: { marginHorizontal: -20 },
  words: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 28, gap: 10 },
  stand: { maxWidth: 520 },
});
