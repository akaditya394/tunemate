/** A bottom sheet on frosted glass: used for safety options and pickers. Android back closes it. */
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass } from "./Glass";
import { useTheme } from "./theme";

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={[styles.wrap, { paddingBottom: insets.bottom + 12 }]}>
          {/* Nothing blurs what's behind a sheet, so at night the glass is near-solid: the page mustn't read through it. */}
          <Glass tier="float" style={[styles.sheet, t.night && styles.solid]}>
            {children}
          </Glass>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.6)" },
  wrap: { paddingHorizontal: 12 },
  sheet: { padding: 20, gap: 14 },
  solid: { backgroundColor: "rgba(14,14,14,0.97)" },
});
