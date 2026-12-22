/** A mixtape in its own colours: the title, who it's from, and how it starts. */
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { themeOf } from "@tunemate/core/community/shared";
import { rgba } from "@tunemate/core/tokens";
import { pairOf, TILE_BLACK } from "@tunemate/core/tokens/tiles";
import { Cover } from "./Cover";
import { Text } from "./Text";
import { Poster, Weave } from "./Wall";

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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, from ${from}, ${count} songs${badge ? `, ${badge}` : ""}. ${footer ?? ""}`}
      onPress={() => router.push({ pathname: "/mixtapes/[id]", params: { id } })}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Poster pair={pairOf(id)}>
        <Weave seed={id} cols={30} rows={3} style={styles.strip} />
        <View style={styles.words}>
        <View style={styles.top}>
          <Text variant="small" tone="soft" style={styles.flex} numberOfLines={1}>
            {themeOf(theme).label}
          </Text>
          {badge ? (
            <View style={[styles.badge, styles.dark]}>
              <Text variant="small" size={13} weight={700} tone="onAccent">
                {badge}
              </Text>
            </View>
          ) : null}
        </View>
        <Text variant="display" size={39} numberOfLines={3}>
          {title}
        </Text>
        <Text variant="small" size={15} tone="soft">
          from {from}, {count} songs
        </Text>
        <View style={styles.covers}>
          {covers.slice(0, 4).map((c) => (
            <View key={c.position} style={styles.flex}>
              <Cover url={c.art_url} seed={(c.title ?? "") + c.position} label={c.title ?? ""} />
            </View>
          ))}
        </View>
        {footer ? (
          <Text variant="small" size={15} tone="soft">
            {footer}
          </Text>
        ) : null}
        </View>
      </Poster>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { transform: [{ scale: 0.98 }] },
  top: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 26 },
  strip: { height: 48 },
  covers: { flexDirection: "row", gap: 6, marginTop: 10 },
  words: { padding: 16, gap: 5 },
  dark: { backgroundColor: rgba(TILE_BLACK) },
  badge: { paddingHorizontal: 10, paddingVertical: 2 },
});
