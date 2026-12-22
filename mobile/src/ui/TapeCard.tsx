/** A mixtape, lit by its own first cover: the title, who it's from, and how it starts. */
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { themeOf } from "@tunemate/core/community/shared";
import { tapeGlow } from "@tunemate/core/tokens/stage";
import { Cover } from "./Cover";
import { Light } from "./Light";
import { Text } from "./Text";
import { radius, useTheme } from "./theme";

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
  const [box, setBox] = useState({ width: 0, height: 0 });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, from ${from}, ${count} songs${badge ? `, ${badge}` : ""}. ${footer ?? ""}`}
      onPress={() => router.push({ pathname: "/mixtapes/[id]", params: { id } })}
      onLayout={(e) => setBox(e.nativeEvent.layout)}
      style={({ pressed }) => [styles.card, { backgroundColor: t.c.raised }, pressed && styles.pressed]}
    >
      {box.width > 0 && <Light left={covers.find((c) => c.art_url)?.art_url} glow={tapeGlow(theme)} width={box.width} height={box.height} />}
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
      <View style={styles.covers}>
        {covers.slice(0, 4).map((c) => (
          <View key={c.position} style={styles.flex}>
            <Cover url={c.art_url} seed={c.title ?? id} />
          </View>
        ))}
      </View>
      {footer ? (
        <Text variant="small" size={15} tone="soft">
          {footer}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: radius.panel, overflow: "hidden", padding: 18, gap: 4 },
  pressed: { transform: [{ scale: 0.98 }] },
  top: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 26 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  covers: { flexDirection: "row", gap: 8, marginTop: 12, marginBottom: 6 },
});
