/** A list row on glass: leading art, title, subtitle, trailing detail. Pressable when given onPress. */
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Glass } from "./Glass";
import { Text } from "./Text";

interface Props {
  lead?: ReactNode;
  title: string;
  subtitle?: string;
  trail?: ReactNode;
  onPress?: () => void;
  /** Extra content under the row (actions). */
  children?: ReactNode;
}

export function Row({ lead, title, subtitle, trail, onPress, children }: Props) {
  const body = (
    <View style={styles.row}>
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
    </View>
  );
  return (
    <Glass tier="raised">
      {onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title} onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
          {body}
        </Pressable>
      ) : (
        body
      )}
      {children ? <View style={styles.extra}>{children}</View> : null}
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
  pressed: { opacity: 0.75 },
  extra: { paddingHorizontal: 14, paddingBottom: 14, gap: 8 },
  section: { marginBottom: -8 },
});
