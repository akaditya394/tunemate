/** A list row on glass: leading art, title, subtitle, trailing detail. */
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Glass } from "./Glass";
import { Text } from "./Text";

export function Row({ lead, title, subtitle, trail }: { lead?: ReactNode; title: string; subtitle?: string; trail?: ReactNode }) {
  return (
    <Glass tier="raised" style={styles.row}>
      {lead}
      <View style={styles.text}>
        <Text weight={600} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="small" tone="muted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trail}
    </Glass>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Text variant="label" style={styles.section}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
  text: { flex: 1, gap: 2 },
  section: { marginBottom: -8 },
});
