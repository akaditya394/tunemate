/** A mixtape under its own covers, spliced: the title, who it's from, and how it starts. */
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { themeOf } from "@tunemate/core/community/shared";
import { Print } from "./Print";
import { Text } from "./Text";
import { useTheme } from "./theme";

interface Props {
  id: string;
  title: string;
  theme: string;
  from: string;
  covers: { position: number; art_url: string | null; title?: string }[];
  count?: number;
  badge?: string | null;
  footer?: string;
}

export function TapeCard({ id, title, theme, from, covers, count = covers.length, badge, footer }: Props) {
  const t = useTheme();
  const [box, setBox] = useState(0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, from ${from}, ${count} songs${badge ? `, ${badge}` : ""}. ${footer ?? ""}`}
      onPress={() => router.push({ pathname: "/mixtapes/[id]", params: { id } })}
      onLayout={(e) => setBox(e.nativeEvent.layout.width - 4)}
      style={({ pressed }) => [styles.card, { borderColor: t.c.accent }, pressed && styles.pressed]}
    >
      {covers.some((c) => c.art_url) ? (
        <View style={[styles.picture, { borderBottomColor: t.c.accent }]}>
          <Print art={covers.slice(0, 4).map((c) => c.art_url)} width={box} height={132} />
        </View>
      ) : null}
      <View style={styles.words}>
        <View style={styles.top}>
          <Text variant="small" tone="soft" style={styles.flex} numberOfLines={1}>
            {themeOf(theme).label}
          </Text>
          {badge ? (
            <View style={[styles.badge, { backgroundColor: t.c.accent }]}>
              <Text variant="small" size={13} weight={700} tone="onAccent">
                {badge}
              </Text>
            </View>
          ) : null}
        </View>
        <Text variant="display" size={26} numberOfLines={3}>
          {title}
        </Text>
        <Text variant="small" size={15} tone="soft">
          from {from}, {count} songs
        </Text>
        {footer ? (
          <Text variant="small" size={15} tone="soft">
            {footer}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 2 },
  pressed: { transform: [{ scale: 0.98 }] },
  top: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 26 },
  picture: { height: 134, borderBottomWidth: 2 },
  words: { padding: 16, gap: 5 },
  badge: { paddingHorizontal: 10, paddingVertical: 2 },
});
