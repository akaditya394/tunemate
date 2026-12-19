import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { surface } from "./Glass";
import { Text } from "./Text";
import { font, useTheme } from "./theme";

interface Props extends TextInputProps {
  label: string;
  hint?: string;
}

export function Field({ label, hint, style, ...input }: Props) {
  const t = useTheme();
  return (
    <View style={styles.wrap}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={t.c.inkFaint}
        selectionColor={t.c.yellow}
        accessibilityLabel={label}
        {...input}
        style={[styles.input, surface("panel", t), { borderWidth: 1, borderColor: t.c.inkFaint, borderRadius: t.radii.field, color: t.c.ink, fontFamily: font() }, style]}
      />
      {hint ? (
        <Text variant="small" tone="muted" style={styles.hint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { marginLeft: 2 },
  input: { minHeight: 48, paddingHorizontal: 14, fontSize: 16 },
  hint: { marginLeft: 2 },
});
