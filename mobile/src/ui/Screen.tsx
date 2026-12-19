/**
 * A tab or stack page: the page colour, safe areas, pull to refresh, and the heading.
 */
import type { ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "./Text";
import { useTheme } from "./theme";

export const TAB_BAR_SPACE = 96;

interface Props {
  kicker?: string;
  /** Up to three parts, joined: "The", "crate", "" */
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

export function Screen({ kicker, title, standfirst, right, refreshing, onRefresh, tabs, children }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: t.c.paper }]}>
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
              <Text variant="headline" size={36} style={styles.title} accessibilityRole="header">
                {title.filter(Boolean).join(" ")}
              </Text>
            )}
            {standfirst ? (
              <Text variant="standfirst" style={styles.standfirst}>
                {standfirst}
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
});
