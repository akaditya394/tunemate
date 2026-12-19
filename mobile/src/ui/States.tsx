/** Loading, error and empty states, so every screen handles all three the same way. */
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { ApiError } from "@/api/client";
import { Button } from "./Button";
import { Glass } from "./Glass";
import { Text } from "./Text";
import { Vinyl } from "./Vinyl";

export function Loading({ label = "Dropping the needle…" }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={label}>
      <Vinyl size={48} spin />
      <Text variant="label" style={styles.gap}>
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
    <Glass style={styles.card}>
      <Text variant="kicker">{offline ? "No signal" : "The record skipped"}</Text>
      <Text variant="standfirst" style={styles.gap}>
        {errorMessage(error)}
      </Text>
      {onRetry && <Button kind="ghost" label="Try again" onPress={onRetry} style={styles.button} />}
    </Glass>
  );
}

export function Empty({ title, body, children }: { title: string; body: string; scribble?: string; children?: ReactNode }) {
  return (
    <Glass style={styles.card}>
      <Text variant="headline" size={24}>
        {title}
      </Text>
      <Text variant="standfirst" style={styles.gap}>
        {body}
      </Text>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </Glass>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 64 },
  gap: { marginTop: 12 },
  card: { padding: 20 },
  actions: { marginTop: 16, gap: 10 },
  button: { marginTop: 16, alignSelf: "flex-start" },
});
