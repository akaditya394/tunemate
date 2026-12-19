/** Small pieces shared by stack pages: a back link, cover art, a playable song row, and mixtape theme inks. */
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { themeOf } from "@tunemate/core/community/shared";
import { Text } from "./Text";
import { useTheme, type Theme } from "./theme";

export function Back({ to = "/", label = "← Back" }: { to?: Href; label?: string }) {
  return (
    <Text variant="label" tone="ink" accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace(to))} suppressHighlighting>
      {label}
    </Text>
  );
}

export function Art({ url, size = 48 }: { url: string | null; size?: number }) {
  const t = useTheme();
  return url ? (
    <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: t.radii.art }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
  ) : (
    <View style={{ width: size, height: size, borderRadius: t.radii.art, backgroundColor: t.c.vinyl }} />
  );
}

/** A song with its sleeve; tapping opens it on its platform when it has a link. */
export function SongRow({ index, title, artist, art, url, children }: { index?: number; title: string; artist: string; art: string | null; url: string | null; children?: ReactNode }) {
  const body = (
    <View style={styles.song}>
      {index !== undefined && (
        <Text variant="mono" weight={700} size={13} tone="red" style={styles.no}>
          {String(index + 1).padStart(2, "0")}
        </Text>
      )}
      <Art url={art} size={44} />
      <View style={styles.flex}>
        <Text weight={600} numberOfLines={1}>
          {title}
        </Text>
        <Text variant="small" tone="muted" numberOfLines={1}>
          by {artist}
        </Text>
      </View>
      {url ? (
        <Text variant="label" size={13} tone="red">
          ▶
        </Text>
      ) : null}
    </View>
  );
  return (
    <View style={styles.songWrap}>
      {url ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`Play ${title} by ${artist}`} onPress={() => Linking.openURL(url)} style={({ pressed }) => pressed && styles.pressed}>
          {body}
        </Pressable>
      ) : (
        body
      )}
      {children}
    </View>
  );
}

const RISO = { "bg-riso-pink": "pink", "bg-riso-blue": "blue", "bg-riso-yellow": "yellow", "bg-riso-green": "green", "bg-riso-red": "red" } as const;

/** A mixtape theme's colours: core names them as the website's riso classes; here they become theme inks. */
export function tapeInk(themeId: string, t: Theme) {
  const th = themeOf(themeId);
  return { ...th, bg: t.c.block[RISO[th.bg]], fg: th.fg === "text-vinyl" ? t.c.vinyl : t.c.cream };
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 1 },
  songWrap: { gap: 6 },
  song: { flexDirection: "row", alignItems: "center", gap: 12 },
  no: { width: 20, textAlign: "center" },
  pressed: { opacity: 0.7 },
});
