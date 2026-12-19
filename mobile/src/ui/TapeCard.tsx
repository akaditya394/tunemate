/** A mixtape as a J-card: theme colour, hand-written title, the first few sleeves, who it's from, and a status badge. */
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import type { TapeCover } from "@tunemate/core/api/community";
import { Art, tapeInk } from "./Bits";
import { Text } from "./Text";
import { useTheme } from "./theme";

interface Props {
  id: string;
  title: string;
  theme: string;
  from: string;
  covers: TapeCover[];
  badge: string | null;
  footer: string;
}

export function TapeCard({ id, title, theme, from, covers, badge, footer }: Props) {
  const t = useTheme();
  const ink = tapeInk(theme, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, from ${from}, ${covers.length} tracks${badge ? `, ${badge}` : ""}. ${footer}`}
      onPress={() => router.push({ pathname: "/mixtapes/[id]", params: { id } })}
      style={({ pressed }) => [styles.card, { backgroundColor: ink.bg, borderRadius: t.radii.card }, pressed && styles.pressed]}
    >
      <View style={[styles.label, { backgroundColor: t.c.cream, borderRadius: 14 }]}>
        <Text variant="label" size={13} weight={700} style={{ color: t.c.vinyl, opacity: 0.6 }}>
          {ink.emoji} {ink.label}
        </Text>
        <Text variant="headline" size={28} style={{ color: t.c.vinyl }} numberOfLines={2}>
          {title}
        </Text>
        <View style={styles.covers}>
          {covers.slice(0, 6).map((c) => (
            <Art key={c.position} url={c.art_url} size={34} />
          ))}
        </View>
      </View>
      <View style={styles.foot}>
        <Text variant="label" weight={700} style={{ color: ink.fg }}>
          from {from} · {covers.length} tracks
        </Text>
        <Text variant="standfirst" size={14} style={{ color: ink.fg }}>
          {footer}
        </Text>
      </View>
      {badge && (
        <View style={[styles.badge, { backgroundColor: t.c.yellow }]}>
          <Text variant="mono" weight={700} size={13} style={{ color: t.c.vinyl }}>
            {badge}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 12, gap: 10 },
  pressed: { opacity: 0.85 },
  label: { padding: 14, gap: 6 },
  covers: { flexDirection: "row", gap: 4, flexWrap: "wrap" },
  foot: { gap: 2, paddingHorizontal: 4 },
  badge: { position: "absolute", right: 10, top: 10, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});
