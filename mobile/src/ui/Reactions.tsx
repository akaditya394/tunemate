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
  /** Hide the unused emoji until pressed (song rows). */
  compact?: boolean;
}

export function Reactions({ counts, mine, compact, ...target }: Props) {
  const t = useTheme();
  const react = useReact();
  const [state, setState] = useState({ counts, mine });
  const [error, setError] = useState<string | null>(null);

  function choose(emoji: string) {
    const prev = state;
    const next = { counts: { ...state.counts }, mine: state.mine === emoji ? null : emoji };
    if (state.mine) next.counts[state.mine] = Math.max(0, (next.counts[state.mine] ?? 1) - 1);
    if (next.mine) next.counts[next.mine] = (next.counts[next.mine] ?? 0) + 1;
    setState(next);
    setError(null);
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
          const quiet = compact && !n && !on;
          return (
            <Pressable
              key={r.emoji}
              accessibilityRole="button"
              accessibilityLabel={`${r.label}${n ? `, ${n}` : ""}`}
              accessibilityState={{ selected: on }}
              hitSlop={4}
              onPress={() => choose(r.emoji)}
              style={[styles.chip, { borderRadius: 999, borderColor: on ? t.c.red : "transparent", backgroundColor: on ? "rgba(229,67,45,0.16)" : "transparent" }, quiet && styles.quiet]}
            >
              <Text size={15}>{r.emoji}</Text>
              {n > 0 && (
                <Text variant="mono" size={11} weight={700} tone={on ? "red" : "muted"}>
                  {n}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {error && (
        <Text variant="small" tone="red">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 2 },
  chip: { flexDirection: "row", alignItems: "center", gap: 3, minHeight: 32, minWidth: 32, paddingHorizontal: 7, justifyContent: "center", borderWidth: 1.5 },
  quiet: { opacity: 0.4 },
});
