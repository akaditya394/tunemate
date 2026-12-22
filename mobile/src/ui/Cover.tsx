/** Covers and songs: a square cover, a song row, and shelves of both that run off the edge of the screen. */
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { videoId } from "@tunemate/core/music/video-id";
import { Inked, largeArt } from "./Print";
import { Head } from "./Row";
import { Text } from "./Text";
import { useTheme } from "./theme";

export interface Song {
  title: string;
  artist: string;
  art: string | null | undefined;
  url?: string | null;
}

/** Where a song plays: its own link, or YouTube Music when its cover tells us the video. */
export function songUrl(s: Pick<Song, "art" | "url">): string | null {
  if (s.url) return s.url;
  const id = videoId(s.art);
  return id ? `https://music.youtube.com/watch?v=${id}` : null;
}

export function playSong(s: Pick<Song, "art" | "url">) {
  const url = songUrl(s);
  if (!url) return;
  if (Platform.OS !== "web") Haptics.selectionAsync();
  void Linking.openURL(url);
}

/**
 * A cover, square. Artwork is stored small: big covers show the stored picture at once, then the large one when the
 * video has it. It's printed in the page's ink, and comes up in its own colours while you touch it (`lit`).
 * Without art it shows the title.
 */
export function Cover({ url, seed, label, size, big, lit, style }: { url: string | null | undefined; seed: string; label?: string; size?: number; big?: boolean; lit?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const [sharp, setSharp] = useState(false);
  const large = big ? largeArt(url) : null;
  const box: ViewStyle = size ? { width: size, height: size } : { width: "100%", aspectRatio: 1 };
  if (!url) {
    return (
      <View style={[styles.cover, box, { backgroundColor: t.c.wash }, style]}>
        {size && size < 90 ? (
          <Text variant="title" size={size * 0.4} style={styles.letter}>
            {[...seed.trim()][0]?.toUpperCase()}
          </Text>
        ) : (
          <Text variant="title" size={15} numberOfLines={3} style={styles.name}>
            {label ?? seed}
          </Text>
        )}
      </View>
    );
  }
  return (
    <Inked off={lit} style={[styles.cover, box, { backgroundColor: t.c.raised }, style]}>
      <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessible={false} accessibilityIgnoresInvertColors />
      {large ? (
        <Image
          source={{ uri: large }}
          style={[StyleSheet.absoluteFill, { opacity: sharp ? 1 : 0 }]}
          contentFit="cover"
          // YouTube answers a missing size with a 120px blank.
          onLoad={(e) => e.source.width > 320 && setSharp(true)}
          accessible={false}
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </Inked>
  );
}

export function PlayIcon({ size = 18, color }: { size?: number; color?: string }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 3.500v17L20.500 12z" fill={color ?? t.c.ink} />
    </Svg>
  );
}

const hint = "Opens where the song plays";

/** A cover you can play, with the song's name under it when `named`. */
export function SongCover({ song, big = true, named, style }: { song: Song; big?: boolean; named?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const can = !!songUrl(song);
  return (
    <Pressable disabled={!can} accessibilityRole={can ? "link" : "image"} accessibilityLabel={`${can ? "Play " : ""}${song.title} by ${song.artist}`} accessibilityHint={can ? hint : undefined} onPress={() => playSong(song)} style={({ pressed }) => [style, pressed && styles.press]}>
      {({ pressed }) => (
        <>
          <View>
            <Cover url={song.art} seed={song.title + song.artist} label={song.title} big={big} lit={pressed} />
            {can && named ? (
              <View style={[styles.badge, { backgroundColor: t.c.accent }]}>
                <PlayIcon size={15} color={t.c.onAccent} />
              </View>
            ) : null}
          </View>
          {named ? (
            <View style={styles.caption}>
              <Text variant="title" size={15} numberOfLines={2}>
                {song.title}
              </Text>
              <Text variant="small" tone="muted" numberOfLines={1}>
                {song.artist}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

/** A song: number (in a mixtape), cover, title, artist. Tapping plays it. `trail` sits at the end; children go under it. */
export function SongRow({ song, index, trail, children }: { song: Song; index?: number; trail?: ReactNode; children?: ReactNode }) {
  const t = useTheme();
  const can = !!songUrl(song);
  return (
    <View>
      <Pressable disabled={!can} accessibilityRole={can ? "link" : undefined} accessibilityLabel={`${can ? "Play " : ""}${song.title} by ${song.artist}`} accessibilityHint={can ? hint : undefined} onPress={() => playSong(song)} style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.c.wash }]}>
        {({ pressed }) => (
          <>
            {index !== undefined ? (
              <Text variant="small" size={15} tone="muted" style={styles.no}>
                {index + 1}
              </Text>
            ) : null}
            <Cover url={song.art} seed={song.title + song.artist} size={50} lit={pressed} />
            <View style={styles.words}>
              <Text variant="title" numberOfLines={1}>
                {song.title}
              </Text>
              <Text variant="small" tone="muted" numberOfLines={1}>
                {song.artist}
              </Text>
            </View>
            {trail ?? (can ? <PlayIcon size={17} color={t.c.accent} /> : null)}
          </>
        )}
      </Pressable>
      {children ? <View style={index !== undefined ? styles.under : undefined}>{children}</View> : null}
    </View>
  );
}

/** A titled row that scrolls off the right edge of the screen (pages have 20px at each side). */
export function Shelf({ title, caption, right, children }: { title?: string; caption?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.shelf}>
      {title ? <Head title={title} caption={caption} right={right} /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.items}>
        {children}
      </ScrollView>
    </View>
  );
}

/** Songs four to a column, so a lot fit in a little height. */
export function SongShelf({ title, caption, songs }: { title: string; caption?: string; songs: Song[] }) {
  const { width } = useWindowDimensions();
  const cols = Array.from({ length: Math.ceil(songs.length / 4) }, (_, i) => songs.slice(i * 4, i * 4 + 4));
  const rows = (c: Song[]) => c.map((s, i) => <SongRow key={`${s.title}${s.artist}${i}`} song={s} />);
  if (cols.length < 2) {
    return (
      <View style={styles.shelf}>
        <Head title={title} caption={caption} />
        <View>{rows(songs)}</View>
      </View>
    );
  }
  return (
    <Shelf title={title} caption={caption}>
      {cols.map((c, i) => (
        <View key={i} style={{ width: Math.min(width * 0.82, 380) }}>
          {rows(c)}
        </View>
      ))}
    </Shelf>
  );
}

/** Up to four covers side by side, one per artist when that leaves enough (songs off one album share a picture). */
export function CoverRow({ songs }: { songs: Song[] }) {
  const one = (key: (s: Song) => string) => {
    const seen = new Set<string>();
    return songs.filter((s) => s.art && !seen.has(key(s)) && seen.add(key(s)));
  };
  const artists = one((s) => s.artist);
  const list = (artists.length >= 3 ? artists : one((s) => s.art!)).slice(0, 4);
  if (list.length < 3) return null;
  return (
    <View style={styles.four}>
      {list.map((s) => (
        <SongCover key={s.art} song={s} style={styles.quarter} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { overflow: "hidden", justifyContent: "center" },
  letter: { textAlign: "center" },
  name: { position: "absolute", left: 10, right: 10, bottom: 10 },
  press: { transform: [{ scale: 0.98 }] },
  badge: { position: "absolute", right: 0, bottom: 0, width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  caption: { marginTop: 9, gap: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 13, minHeight: 62, paddingVertical: 6, paddingHorizontal: 8, marginHorizontal: -8 },
  no: { width: 20, textAlign: "center", fontVariant: ["tabular-nums"] },
  words: { flex: 1, gap: 1 },
  under: { paddingLeft: 88, marginTop: -8 },
  shelf: { gap: 14 },
  bleed: { marginHorizontal: -20 },
  items: { paddingHorizontal: 20, gap: 14 },
  four: { flexDirection: "row", gap: 6 },
  quarter: { flex: 1 },
});
