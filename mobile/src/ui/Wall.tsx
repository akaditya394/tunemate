/** Colour, patterns and pictures: posters in someone's own pair, the pattern grown from their id, and covers set among it. As on the website. */
import { Image } from "expo-image";
import { memo, useMemo, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { PAIRS, pairOf, WEAVE_ROW, weave } from "@tunemate/core/tokens/tiles";
import { PairContext, useTheme } from "./theme";

const YT = /^https:\/\/i\.ytimg\.com\/vi\/([\w-]{6,})\//;
/** The large version of a YouTube cover, when the video has one. */
export const largeArt = (url?: string | null) => {
  const id = url?.match(YT)?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/hq720.jpg` : null;
};

/** Everything inside takes this pair's accent. */
export function Pair({ pair, children }: { pair: number; children: ReactNode }) {
  const value = useMemo(() => ({ pair, poster: false }), [pair]);
  return <PairContext value={value}>{children}</PairContext>;
}

/** Everything inside is black on this pair's bright colour. */
export function Poster({ pair, style, children }: { pair: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const value = useMemo(() => ({ pair, poster: true }), [pair]);
  return (
    <PairContext value={value}>
      <Fill style={style}>{children}</Fill>
    </PairContext>
  );
}

function Fill({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.c.pop }, style]}>{children}</View>;
}

interface WeaveProps {
  seed: string;
  /** One row per score, its bands as wide as the score. */
  scores?: number[];
  cols?: number;
  rows?: number;
  /** Another pair than the one it sits in. */
  pair?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/** A tile of pattern. The seed decides it, so a person's is always theirs. */
export const Weave = memo(function Weave({ seed, scores, cols = 16, rows = 6, pair, label, style }: WeaveProps) {
  const t = useTheme(pair);
  const key = scores?.join();
  // One shape for the whole tile: rows only need to be apart when they move.
  const d = useMemo(() => weave(seed, { cols, rows, scores: key ? key.split(",").map(Number) : undefined }).join(""), [seed, cols, rows, key]);
  const read = label ? ({ accessible: true, accessibilityRole: "image", accessibilityLabel: label } as const) : ({ importantForAccessibility: "no-hide-descendants", accessibilityElementsHidden: true } as const);
  return (
    <View {...read} style={[styles.clip, { backgroundColor: t.c.deep }, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${cols * 10} ${rows * WEAVE_ROW}`} preserveAspectRatio="xMidYMid slice">
        <Path d={d} fill={t.c.pop} />
      </Svg>
    </View>
  );
});

/** One cover filling a box. YouTube's wide pictures are the square cover with bars, so only the middle is used. */
function Sheet({ url, width, height }: { url: string; width: number; height: number }) {
  const t = useTheme();
  const [sharp, setSharp] = useState(false);
  const side = Math.max(width, height);
  const big = largeArt(url);
  const box = (w: number) => ({ position: "absolute", width: w, height: side, left: (width - w) / 2, top: (height - side) / 2 }) as const;
  return (
    <View style={[styles.clip, { width, height, backgroundColor: t.c.deep }]}>
      <Image source={{ uri: url }} style={box(side)} contentFit="cover" transition={0} accessible={false} />
      {big ? (
        // YouTube answers a missing size with a 120px blank.
        <Image source={{ uri: big }} style={[box(side * (16 / 9)), { opacity: sharp ? 1 : 0 }]} contentFit="cover" onLoad={(e) => e.source.width > 320 && setSharp(true)} accessible={false} />
      ) : null}
    </View>
  );
}

const WALL = 176;

/** The picture side of a poster, across the top of a page: up to two covers with tiles of pattern between them. */
export function Wall({ art = [], seed }: { art?: (string | null | undefined)[]; seed: string }) {
  const { width } = useWindowDimensions();
  const [a, b] = [...new Set(art.filter((u): u is string => !!u))];
  const wide = Math.ceil((width * 3) / 8);
  const mid = width - wide * 2;
  return (
    <Animated.View key={`${seed}${a}${b}`} entering={FadeIn.duration(260)} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={styles.wall}>
      {a ? <Sheet url={a} width={wide} height={WALL} /> : <Weave seed={`${seed}a`} cols={16} rows={7} style={{ width: wide }} />}
      <View style={{ width: mid }}>
        <Weave seed={seed} cols={8} rows={5} style={styles.fill} />
        <Weave seed={`${seed}b`} cols={10} rows={3} pair={(pairOf(seed) + 2) % PAIRS.length} style={styles.fill} />
      </View>
      {b ? <Sheet url={b} width={wide} height={WALL} /> : <Weave seed={`${seed}d`} cols={16} rows={4} style={{ width: wide }} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { overflow: "hidden" },
  wall: { flexDirection: "row", height: WALL, overflow: "hidden" },
});
