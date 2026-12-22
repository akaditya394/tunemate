/** A 0–100 score as a playhead: how far through the bar you are is the score. No score, an empty bar and a dash. */
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { useTheme } from "./theme";

export function Bar({ value, knob }: { value: number; knob?: boolean }) {
  const t = useTheme();
  const v = Math.min(100, Math.max(0, value));
  return (
    <View style={[styles.track, { backgroundColor: t.c.wash }]}>
      <View style={[styles.fill, { width: `${v}%`, backgroundColor: t.c.accent }]} />
      {knob ? <View style={[styles.knob, { left: `${Math.max(1.5, Math.min(98.5, v))}%`, backgroundColor: t.c.accent }]} /> : null}
    </View>
  );
}

export function DialStrip({ label, value, left, right, hint }: { label: string; value: number | null; left?: string; right?: string; hint?: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value === null ? "not enough songs yet" : `${Math.round(value)} out of 100`}. ${hint ?? ""}`} style={styles.wrap}>
      <View style={styles.between}>
        <Text variant="title" size={18} tone={value === null ? "muted" : "ink"}>
          {label}
        </Text>
        <Text variant="title" size={18}>
          {value === null ? "–" : Math.round(value)}
        </Text>
      </View>
      <Bar value={value ?? 0} knob={value !== null} />
      {left && right ? (
        <View style={styles.between}>
          <Text variant="small" tone="muted">
            {left}
          </Text>
          <Text variant="small" tone="muted">
            {right}
          </Text>
        </View>
      ) : null}
      {hint ? (
        <Text variant="small" size={15} tone="soft">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** A named share of something: the word, its percentage, and how much of the bar it fills. */
export function ShareBar({ name, share, caps }: { name: string; share: number; caps?: boolean }) {
  const n = Math.round(share * 100);
  return (
    <View accessible accessibilityLabel={`${name}, ${n} percent`} style={styles.wrap}>
      <View style={styles.between}>
        <Text variant="title" size={17} style={caps ? styles.caps : undefined}>
          {name}
        </Text>
        <Text size={15} tone="muted">
          {n}%
        </Text>
      </View>
      <Bar value={n} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
  track: { height: 4, borderRadius: 2, marginVertical: 4 },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 2 },
  knob: { position: "absolute", top: -4, width: 12, height: 12, marginLeft: -6, borderRadius: 6 },
  caps: { textTransform: "capitalize" },
});
