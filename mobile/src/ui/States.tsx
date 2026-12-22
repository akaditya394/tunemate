/** Loading, error and empty states, so every screen handles all three the same way. */
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import { ApiError } from "@/api/client";
import { Button } from "./Button";
import { Text } from "./Text";
import { useTheme } from "./theme";
import { Weave } from "./Wall";

/** One bar of a level meter. */
function Level({ delay, pair }: { delay: number; pair: number }) {
  const t = useTheme(pair);
  const still = useReducedMotion();
  const v = useSharedValue(0.45);
  useEffect(() => {
    if (!still) v.value = withDelay(delay, withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [still, delay, v]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: v.value }] }));
  return <Animated.View style={[styles.level, { backgroundColor: t.c.accent }, style]} />;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.levels}>
        {[0, 240, 120, 360].map((d, i) => (
          <Level key={d} delay={d} pair={i} />
        ))}
      </View>
      <Text variant="small" size={15} tone="muted">
        {label}
      </Text>
    </View>
  );
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  return "Something went wrong. Try again in a moment.";
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const offline = error instanceof ApiError && error.code === "network";
  return (
    <Empty title={offline ? "You're offline" : "That didn't load"} body={errorMessage(error)}>
      {onRetry && <Button kind="ghost" label="Try again" onPress={onRetry} style={styles.start} />}
    </Empty>
  );
}

/** Sits straight on the page, under tiles of pattern where the covers will go. */
export function Empty({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.tiles}>
        {[64, 46, 32].map((s, i) => (
          <Weave key={s} seed={title + i} cols={8} rows={4} style={{ width: s, height: s }} />
        ))}
      </View>
      <Text variant="display" size={42}>
        {title}
      </Text>
      <Text size={17} tone="soft">
        {body}
      </Text>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

/** What just happened, under the thing that did it. */
export function Note({ ok, children }: { ok?: boolean; children: ReactNode }) {
  return (
    <Text variant="small" size={15} tone={ok ? "soft" : "danger"} accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 64, gap: 14 },
  levels: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 30 },
  level: { width: 7, height: 30, transformOrigin: "bottom" },
  tiles: { flexDirection: "row", alignItems: "flex-end", gap: 6, marginBottom: 6 },
  empty: { gap: 10, paddingVertical: 12, maxWidth: 520 },
  actions: { marginTop: 8, gap: 10, alignItems: "flex-start" },
  start: { alignSelf: "flex-start" },
});
