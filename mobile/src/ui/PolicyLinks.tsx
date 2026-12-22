/** Links to the website's Privacy Policy, Terms and Community Guidelines, opened in the in-app browser. */
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, View } from "react-native";
import { env } from "@/lib/env";
import { Text } from "./Text";

export const POLICIES = [
  { path: "/privacy", label: "Privacy" },
  { path: "/terms", label: "Terms" },
  { path: "/guidelines", label: "Guidelines" },
] as const;

export const openPolicy = (path: string) => WebBrowser.openBrowserAsync(`${env.apiUrl}${path}`);

export function PolicyLinks() {
  return (
    <View style={styles.row}>
      {POLICIES.map((p) => (
        <Text key={p.path} variant="small" size={15} tone="muted" accessibilityRole="link" onPress={() => openPolicy(p.path)} style={styles.link}>
          {p.label}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: 18 },
  link: { paddingVertical: 10, textDecorationLine: "underline" },
});
