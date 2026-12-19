/**
 * People as radio stations (the website's Tuner): the scale slides under a fixed needle and snaps to each
 * person, the number follows it, the signal fades between people, and each station clicks as it passes.
 */
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, View, type ScrollViewInstance } from "react-native";
import Reanimated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import type { RankedMatch } from "@tunemate/core/api/people";
import { risoFor } from "@tunemate/core/format";
import { DIAL_GAP, layoutDial, nearestStop, scoreAt, signalAt } from "@tunemate/core/taste/dial";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { ConnectAction } from "./ConnectAction";
import { Text } from "./Text";
import { useTheme } from "./theme";

const DISC = 236;
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** "14 artists and 9 songs in common.", or null when only the taste lines up. */
export function common(m: Pick<RankedMatch, "details">): string | null {
  const d = m.details;
  const bits = [d.sharedArtistCount ? count(d.sharedArtistCount, "artist") : null, d.sharedTrackCount ? count(d.sharedTrackCount, "song") : null].filter(Boolean);
  return bits.length ? `${bits.join(" and ")} in common.` : null;
}

const Disc = memo(function Disc({ art, seed }: { art: string | null | undefined; seed: string }) {
  const t = useTheme();
  const still = useReducedMotion();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!still) turn.value = withRepeat(withTiming(360, { duration: 7000, easing: Easing.linear }), -1, false);
  }, [still, turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const ink = risoFor(seed);
  return (
    <Reanimated.View style={[styles.disc, spin]} accessible={false}>
      <Svg width={DISC} height={DISC} viewBox="0 0 236 236">
        <Circle cx={118} cy={118} r={118} fill="#050504" />
        {[108, 99, 90, 81, 72, 63].map((r) => (
          <Circle key={r} cx={118} cy={118} r={r} fill="none" stroke="#33302A" strokeWidth={1.5} />
        ))}
        <Circle cx={118} cy={118} r={43} fill={ink.bg} />
        {!art && <Circle cx={118} cy={92} r={6} fill={t.c.vinyl} />}
      </Svg>
      {art ? <Image source={{ uri: art }} style={styles.label} contentFit="cover" transition={80} /> : null}
      <View style={[styles.hole, { backgroundColor: t.c.paper }]} />
    </Reanimated.View>
  );
});

/** One screen's width of ticks that slides by the remainder, so a long dial costs no more to draw than a short one. */
function Ticks({ x, width }: { x: Animated.Value; width: number }) {
  const t = useTheme();
  const half = width / 2;
  const first = -Math.ceil(half / 50) * 5 - 5;
  const n = Math.ceil((width + 200) / 10);
  return (
    <Animated.View pointerEvents="none" style={[styles.ticks, { transform: [{ translateX: Animated.multiply(Animated.modulo(x, 50), -1) }] }]}>
      {Array.from({ length: n }, (_, i) => {
        const k = first + i;
        const major = k % 5 === 0;
        return <View key={k} style={{ position: "absolute", bottom: 0, left: half + k * 10 - 1, width: 2, height: major ? 26 : 13, backgroundColor: major ? t.c.inkMuted : t.c.inkFaint, opacity: major ? 1 : 0.55 }} />;
      })}
    </Animated.View>
  );
}

/** `people` is best match first. Give it a new key when the line-up or scores change: it starts again from the top. */
export function Tuner({ people, twinId }: { people: RankedMatch[]; twinId: string | null }) {
  const t = useTheme();
  const still = useReducedMotion();
  const scores = useMemo(() => people.map((p) => p.score), [people]);
  const dial = useMemo(() => layoutDial(scores), [scores]);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [big, setBig] = useState(Math.round(scores[0] ?? 0));
  const [x] = useState(() => new Animated.Value(0));
  const [signal] = useState(() => new Animated.Value(1));
  const scroller = useRef<ScrollViewInstance>(null);
  const i = Math.min(index, people.length - 1);
  const m = people[i]!;

  const follow = (at: number) => {
    const n = nearestStop(dial, at);
    signal.setValue(signalAt(dial, at));
    setBig(Math.round(scoreAt(dial, scores, at)));
    if (n !== i) {
      setIndex(n);
      if (Platform.OS !== "web") Haptics.selectionAsync();
    }
  };

  const tune = (n: number) => scroller.current?.scrollTo({ x: dial.stops[Math.max(0, Math.min(people.length - 1, n))], animated: !still });

  const line = m.details.highlight ?? m.details.explanation;
  const art = m.details.sharedTracks[0]?.art ?? m.details.sharedArtists[0]?.imageUrl;
  const step = (back: boolean) => {
    const off = back ? i === 0 : i === people.length - 1;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={back ? "Closer match" : "Next match"}
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={() => tune(i + (back ? -1 : 1))}
        style={({ pressed }) => [styles.step, { backgroundColor: t.c.wash, opacity: off ? 0.45 : 1 }, pressed && { transform: [{ scale: 0.92 }] }]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path d={back ? "M6 5h3v14H6zM20 5v14L10 12z" : "M15 5h3v14h-3zM4 5v14l10-7z"} fill={t.c.ink} />
        </Svg>
      </Pressable>
    );
  };

  return (
    <View style={styles.wrap}>
      <Animated.View style={{ opacity: signal }}>
        <View style={styles.stage}>
          <View style={styles.discBox}>
            <Disc art={art} seed={m.userId} />
          </View>
          {m.userId === twinId && (
            <View style={[styles.twin, { backgroundColor: t.c.yellow }]}>
              <Text variant="label" tone="dark" weight={700}>
                Your taste twin
              </Text>
            </View>
          )}
          <View style={styles.number} accessible={false} importantForAccessibility="no-hide-descendants">
            <Text weight={700} size={150} style={styles.big} maxFontSizeMultiplier={1}>
              {big}
            </Text>
            <Text weight={700} size={42} style={styles.percent} maxFontSizeMultiplier={1}>
              %
            </Text>
          </View>
        </View>
        <View style={styles.words} accessibilityLiveRegion="polite">
          <Text variant="headline" size={34} numberOfLines={1} accessibilityLabel={`${m.displayName}, ${Math.round(m.score)}% in tune`}>
            {[m.displayName, m.city].filter(Boolean).join(", ")}
          </Text>
          <Text variant="standfirst" numberOfLines={3}>
            {/[.!?]$/.test(line) ? line : `${line}.`} {common(m)}
          </Text>
        </View>
      </Animated.View>

      <View style={[styles.dial, { backgroundColor: t.c.paperLight, borderRadius: t.radii.card }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <Ticks x={x} width={width} />
            <Animated.ScrollView
              ref={scroller}
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              snapToOffsets={dial.stops}
              overScrollMode="never"
              scrollEventThrottle={16}
              onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
                useNativeDriver: Platform.OS !== "web",
                listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => follow(e.nativeEvent.contentOffset.x),
              })}
              contentContainerStyle={{ width: dial.width + width, height: 104 }}
            >
              {people.map((p, n) => (
                <Pressable
                  key={p.userId}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: n === i }}
                  accessibilityLabel={`${p.displayName}, ${Math.round(p.score)}% in tune`}
                  onPress={() => tune(n)}
                  style={[styles.station, { left: width / 2 + dial.stops[n]! - DIAL_GAP / 2 }]}
                >
                  <Avatar name={p.displayName} url={p.avatarUrl} seed={p.userId} size={n === i ? 31 : 28} />
                  <Text variant="label" tone={n === i ? "ink" : "muted"} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    {p.displayName}
                  </Text>
                </Pressable>
              ))}
            </Animated.ScrollView>
            <View pointerEvents="none" style={[styles.needle, { left: width / 2 - 2, backgroundColor: t.c.red }]} />
          </>
        )}
      </View>

      <View style={styles.actions}>
        {step(true)}
        <View style={styles.flex}>
          <ConnectAction key={m.userId} otherId={m.userId} state={m.connection} />
        </View>
        <Button kind="ghost" label="Profile" onPress={() => router.push({ pathname: "/member/[id]", params: { id: m.userId } })} />
        {step(false)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  flex: { flex: 1 },
  stage: { height: DISC },
  // Runs off the right edge of the screen (the page has 20px side padding).
  discBox: { position: "absolute", right: -20, top: 0, width: DISC - 36, height: DISC, overflow: "hidden" },
  disc: { width: DISC, height: DISC },
  label: { position: "absolute", left: 75, top: 75, width: 86, height: 86, borderRadius: 43 },
  hole: { position: "absolute", left: 113, top: 113, width: 10, height: 10, borderRadius: 5 },
  twin: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  number: { position: "absolute", left: -4, bottom: -14, flexDirection: "row", alignItems: "flex-end" },
  big: { lineHeight: 150, letterSpacing: -10, fontVariant: ["tabular-nums"] },
  percent: { lineHeight: 52, marginBottom: 14, marginLeft: 10 },
  words: { gap: 4, marginTop: 14, minHeight: 112 },
  dial: { height: 104, overflow: "hidden" },
  ticks: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 },
  station: { position: "absolute", top: 0, width: DIAL_GAP, height: 76, alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 4 },
  needle: { position: "absolute", bottom: 0, width: 4, height: 34, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  actions: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  step: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
});
