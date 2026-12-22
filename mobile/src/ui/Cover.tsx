/** Covers and songs: a square cover, a song row, and shelves of both that run off the edge of the screen. */
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { videoId } from "@tunemate/core/music/video-id";
import { glowFor } from "@tunemate/core/tokens/stage";
import { Head } from "./Row";
import { Text } from "./Text";
import { radius, useTheme } from "./theme";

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

const YT = /^https:\/\/i\.ytimg\.com\/vi\/([\w-]{6,})\//;

/**
 * A cover, square. Artwork is stored small: big covers show the stored picture at once, then the large one when the
 * video has it. Without art it shows the title on its own light.
 */
export function Cover({ url, seed, label, size, big, style }: { url: string | null | undefined; seed: string; label?: string; size?: number; big?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const [sharp, setSharp] = useState(false);
  const id = big ? url?.match(YT)?.[1] : undefined;
  const box: ViewStyle = size ? { width: size, height: size } : { width: "100%", aspectRatio: 1 };
  if (!url) {
    return (
      <View style={[styles.cover, box, { backgroundColor: t.c.raised }, style]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: t.glow(glowFor(seed)) }]} />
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
    <View style={[styles.cover, box, { backgroundColor: t.c.raised }, style]}>
      <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessible={false} accessibilityIgnoresInvertColors />
      {id ? (
        <Image
          source={{ uri: `https://i.ytimg.com/vi/${id}/hq720.jpg` }}
          style={[StyleSheet.absoluteFill, { opacity: sharp ? 1 : 0 }]}
          contentFit="cover"
          // YouTube answers a missing size with a 120px blank.
          onLoad={(e) => e.source.width > 320 && setSharp(true)}
          accessible={false}
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </View>
  );
}

export function PlayIcon({ size = 18, color }: { size?: number; color?: string }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 4.500v15a.8.8 0 0 0 1.200.7l12.300-7.500a.8.8 0 0 0 0-1.400L8.200 3.800A.8.8 0 0 0 7 4.500z" fill={color ?? t.c.ink} />
    </Svg>
  );
}

const hint = "Opens where the song plays";

/** A cover you can play, with the song's name under it when `named`. */
export function SongCover({ song, big = true, named, style }: { song: Song; big?: boolean; named?: boolean; style?: StyleProp<ViewStyle> }) {
  const can = !!songUrl(song);
  return (
    <Pressable disabled={!can} accessibilityRole={can ? "link" : "image"} accessibilityLabel={`${can ? "Play " : ""}${song.title} by ${song.artist}`} accessibilityHint={can ? hint : undefined} onPress={() => playSong(song)} style={({ pressed }) => [style, pressed && styles.press]}>
      <View>
        <Cover url={song.art} seed={song.title + song.artist} label={song.title} big={big} />
        {can && named ? (
          <View style={styles.badge}>
            <PlayIcon size={15} color="#fff" />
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
        {index !== undefined ? (
          <Text variant="small" size={15} tone="muted" style={styles.no}>
            {index + 1}
          </Text>
        ) : null}
        <Cover url={song.art} seed={song.title + song.artist} size={50} />
        <View style={styles.words}>
          <Text variant="title" numberOfLines={1}>
            {song.title}
          </Text>
          <Text variant="small" tone="muted" numberOfLines={1}>
            {song.artist}
          </Text>
        </View>
        {trail ?? (can ? <PlayIcon size={17} color={t.c.muted} /> : null)}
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

const GAP = 8;

/** A few covers as one picture: the first is the biggest. */
export function CoverGrid({ songs }: { songs: Song[] }) {
  const width = useWindowDimensions().width - 40;
  // One cover per artist when that leaves enough: songs off one album share a picture under different addresses.
  const one = (key: (s: Song) => string) => {
    const seen = new Set<string>();
    return songs.filter((s) => s.art && !seen.has(key(s)) && seen.add(key(s)));
  };
  const artists = one((s) => s.artist);
  const list = artists.length >= 3 ? artists : one((s) => s.art!);
  if (list.length < 3) return null;
  const small = list.slice(1, list.length >= 5 ? 5 : 3);
  // Four small covers make a second square beside the big one; two stack next to it. Sized so both sides end level.
  const cell = small.length > 2 ? (width - GAP * 3) / 4 : (width - GAP * 2) / 3;
  const lead = cell * 2 + GAP;
  return (
    <View style={styles.grid}>
      <SongCover song={list[0]!} style={{ width: lead }} />
      <View style={[styles.grid, styles.wrap, { width: small.length > 2 ? lead : cell }]}>
        {small.map((s) => (
          <SongCover key={s.art} song={s} style={{ width: cell }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { borderRadius: radius.art, overflow: "hidden", justifyContent: "center" },
  letter: { textAlign: "center" },
  name: { position: "absolute", left: 10, right: 10, bottom: 10 },
  press: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  badge: { position: "absolute", right: 8, bottom: 8, width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.62)" },
  caption: { marginTop: 9, gap: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 13, minHeight: 62, paddingVertical: 6, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: radius.art },
  no: { width: 20, textAlign: "center", fontVariant: ["tabular-nums"] },
  words: { flex: 1, gap: 1 },
  under: { paddingLeft: 88, marginTop: -8 },
  shelf: { gap: 14 },
  bleed: { marginHorizontal: -20 },
  items: { paddingHorizontal: 20, gap: 14 },
  grid: { flexDirection: "row", gap: GAP },
  wrap: { flexWrap: "wrap" },
});
