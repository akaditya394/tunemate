/** A 0–100 score on a small tuning scale (the website's DialStrip): ticks light up to the needle. No score, no needle. */
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { useTheme } from "./theme";

const TICKS = Array.from({ length: 21 }, (_, i) => i * 5);

export function DialStrip({ label, value, left, right, hint }: { label: string; value: number | null; left?: string; right?: string; hint?: string }) {
  const t = useTheme();
  const v = value === null ? null : Math.min(100, Math.max(0, value));
  return (
    <View accessible accessibilityLabel={`${label}: ${v === null ? "not enough songs yet" : `${v} out of 100`}. ${hint ?? ""}`}>
      <View style={styles.head}>
        <Text weight={600}>{label}</Text>
        <Text variant="headline" size={28}>
          {v ?? "—"}
        </Text>
      </View>
      <View style={styles.scale}>
        {TICKS.map((n) => (
          <View key={n} style={[styles.tick, { backgroundColor: v !== null && n <= v ? t.c.ink : t.c.inkFaint, opacity: v !== null && n <= v ? 1 : 0.45 }]} />
        ))}
        {v !== null && <View style={[styles.needle, { left: `${v}%`, backgroundColor: t.c.red }]} />}
      </View>
      {left && right ? (
        <View style={styles.ends}>
          <Text variant="small" size={13} tone="muted">
            {left}
          </Text>
          <Text variant="small" size={13} tone="muted">
            {right}
          </Text>
        </View>
      ) : null}
      {hint ? (
        <Text variant="small" tone="soft" style={styles.hint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  scale: { height: 28, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 4 },
  tick: { width: 2, height: 16 },
  needle: { position: "absolute", top: 0, bottom: 0, width: 4, marginLeft: -2, borderRadius: 2 },
  ends: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  hint: { marginTop: 4 },
});
