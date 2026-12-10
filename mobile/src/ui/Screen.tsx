/**
 * A tab or stack page: the page colour, night ambience, safe areas, pull to refresh, and the editorial header
 * (kicker, headline with one red word, standfirst) the website uses on every page.
 */
import type { ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ambient } from "./Ambient";
import { Text } from "./Text";
import { useTheme } from "./theme";

export const TAB_BAR_SPACE = 96;

interface Props {
  kicker?: string;
  /** [before, red word, after]: "The", "crate", "" */
  title?: [string, string, string?];
  standfirst?: string;
  scribble?: string;
  right?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Leave room for the floating tab bar. */
  tabs?: boolean;
  children: ReactNode;
}

export function Screen({ kicker, title, standfirst, scribble, right, refreshing, onRefresh, tabs, children }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: t.c.paper }]}>
      <Ambient />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: (tabs ? TAB_BAR_SPACE : 24) + insets.bottom, paddingHorizontal: 20, gap: 20 }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={t.c.red} colors={[t.c.red]} progressBackgroundColor={t.c.paperLight} /> : undefined}
        keyboardShouldPersistTaps="handled"
      >
        {(kicker || title || right) && (
          <View>
            <View style={styles.headRow}>
              {kicker ? <Text variant="kicker">{kicker}</Text> : <View />}
              {right}
            </View>
            {title && (
              <Text variant="headline" size={52} style={styles.title} accessibilityRole="header">
                {title[0] ? `${title[0]} ` : ""}
                <Text variant="headline" size={52} tone="red">
                  {title[1]}
                </Text>
                {title[2] ? ` ${title[2]}` : ""}
              </Text>
            )}
            {standfirst ? (
              <Text variant="standfirst" style={styles.standfirst}>
                {standfirst}
              </Text>
            ) : null}
            {scribble ? (
              <Text variant="hand" tone="red" style={styles.scribble}>
                {scribble}
              </Text>
            ) : null}
          </View>
        )}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  headRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 40 },
  title: { marginTop: 6 },
  standfirst: { marginTop: 10 },
  scribble: { marginTop: 6, transform: [{ rotate: "-2deg" }], alignSelf: "flex-start" },
});
