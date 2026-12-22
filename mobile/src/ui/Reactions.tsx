/** One reaction per member per item, as on the website: tap to react, tap the same one again to take it back. */
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { REACTIONS } from "@tunemate/core/community/shared";
import { useReact, type ReactInput } from "@/api/mutations";
import { errorMessage } from "./States";
import { Text } from "./Text";
import { useTheme } from "./theme";

interface Props extends Omit<ReactInput, "emoji"> {
  counts: Record<string, number>;
  mine: string | null;
  /** Show only what's been used, with a button for the rest (song rows). */
  compact?: boolean;
}

export function Reactions({ counts, mine, compact, ...target }: Props) {
  const t = useTheme();
  const react = useReact();
  const [state, setState] = useState({ counts, mine });
  const [open, setOpen] = useState(!compact);
  const [error, setError] = useState<string | null>(null);

  function choose(emoji: string) {
    const prev = state;
    const next = { counts: { ...state.counts }, mine: state.mine === emoji ? null : emoji };
    if (state.mine) next.counts[state.mine] = Math.max(0, (next.counts[state.mine] ?? 1) - 1);
    if (next.mine) next.counts[next.mine] = (next.counts[next.mine] ?? 0) + 1;
    setState(next);
    setError(null);
    if (compact) setOpen(false);
    Haptics.selectionAsync().catch(() => {});
    react.mutate({ ...target, emoji: next.mine }, {
      onError: (e) => {
        setState(prev);
        setError(errorMessage(e));
      },
    });
  }

  return (
    <View>
      <View style={styles.row}>
        {REACTIONS.map((r) => {
          const n = state.counts[r.emoji] ?? 0;
          const on = state.mine === r.emoji;
          if (!open && !n && !on) return null;
          return (
            <Pressable
              key={r.emoji}
              accessibilityRole="button"
              accessibilityLabel={`${r.label}${n ? `, ${n}` : ""}`}
              accessibilityState={{ selected: on }}
              hitSlop={4}
              onPress={() => choose(r.emoji)}
              style={[styles.chip, { borderRadius: 999, borderColor: on ? t.c.accent : "transparent", backgroundColor: on ? t.c.accentWash : "transparent" }]}
            >
              <Text size={15}>{r.emoji}</Text>
              {n > 0 && (
                <Text variant="small" size={13} weight={700} tone={on ? "accent" : "muted"}>
                  {n}
                </Text>
              )}
            </Pressable>
          );
        })}
        {!open && (
          <Pressable accessibilityRole="button" accessibilityLabel="React" hitSlop={6} onPress={() => setOpen(true)} style={[styles.chip, { borderColor: "transparent" }]}>
            <Text variant="small" size={13} weight={600} tone="muted">
              React
            </Text>
          </Pressable>
        )}
      </View>
      {error && (
        <Text variant="small" size={15} tone="danger">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
  chip: { flexDirection: "row", alignItems: "center", gap: 3, minHeight: 32, minWidth: 32, paddingHorizontal: 7, justifyContent: "center", borderWidth: 1 },
});
