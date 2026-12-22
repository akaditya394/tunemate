/** Section titles, list rows and panels. Rows sit straight on the page; panels hold forms and settings. */
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "./Text";
import { useTheme } from "./theme";

export function Head({ title, caption, right, size = 29 }: { title: string; caption?: string; right?: ReactNode; size?: number }) {
  return (
    <View style={styles.head}>
      <View style={styles.text}>
        {caption ? (
          <Text variant="small" tone="muted">
            {caption}
          </Text>
        ) : null}
        <Text variant="display" size={size} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function Panel({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const t = useTheme();
  return <View style={[styles.panel, { backgroundColor: t.c.raised }, style]}>{children}</View>;
}

interface Props {
  lead?: ReactNode;
  title: string;
  subtitle?: string;
  trail?: ReactNode;
  onPress?: () => void;
  /** Where it leads, read out by screen readers when it isn't obvious. */
  hint?: string;
  /** Extra content under the row (actions). */
  children?: ReactNode;
}

export function Row({ lead, title, subtitle, trail, onPress, hint, children }: Props) {
  const t = useTheme();
  return (
    <View>
      <Pressable
        disabled={!onPress}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityHint={hint}
        accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.c.wash }]}
      >
        {lead}
        <View style={styles.text}>
          <Text variant="title" size={17} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" size={15} tone="muted" numberOfLines={3}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {trail}
      </Pressable>
      {children ? <View style={styles.extra}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  text: { flex: 1, gap: 3 },
  panel: { padding: 18, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 64, paddingVertical: 8, paddingHorizontal: 8, marginHorizontal: -8 },
  extra: { paddingTop: 6, paddingBottom: 10, gap: 8 },
});
