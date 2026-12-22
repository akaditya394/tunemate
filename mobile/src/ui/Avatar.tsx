import { Image } from "expo-image";
import { View } from "react-native";
import { initials } from "@tunemate/core/format";
import { Text } from "./Text";
import { useTheme } from "./theme";

/** A member: round, so people never look like covers. Their photo in its own colours, or initials in the ink (`quiet`: outlined, for artists). */
export function Avatar({ name, url, size = 48, quiet }: { name: string; url: string | null; size?: number; quiet?: boolean }) {
  const t = useTheme();
  const frame = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} style={frame} contentFit="cover" transition={150} accessibilityLabel={name} />;
  return (
    <View style={[frame, quiet ? { borderWidth: 2, borderColor: t.c.accent } : { backgroundColor: t.c.accent }, { alignItems: "center", justifyContent: "center" }]} accessibilityLabel={name}>
      <Text variant="title" weight={800} size={size * 0.36} tone={quiet ? "accent" : "onAccent"} maxFontSizeMultiplier={1}>
        {initials(name)}
      </Text>
    </View>
  );
}
