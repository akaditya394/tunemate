import { useState } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { Text } from "./Text";
import { font, radius, useTheme } from "./theme";

interface Props extends TextInputProps {
  label: string;
  hint?: string;
}

export function Field({ label, hint, style, ...input }: Props) {
  const t = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text variant="small" size={15} weight={600} style={styles.label}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={t.c.muted}
        selectionColor={t.c.accent}
        accessibilityLabel={label}
        {...input}
        onFocus={(e) => (setFocus(true), input.onFocus?.(e))}
        onBlur={(e) => (setFocus(false), input.onBlur?.(e))}
        style={[styles.input, { backgroundColor: t.c.wash, borderColor: focus ? t.c.ink : "transparent", color: t.c.ink, fontFamily: font() }, style]}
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
  input: { minHeight: 50, paddingHorizontal: 16, fontSize: 16, borderWidth: 1.5, borderRadius: radius.field },
  hint: { marginLeft: 2 },
});
