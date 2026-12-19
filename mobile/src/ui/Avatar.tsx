import { Image } from "expo-image";
import { View } from "react-native";
import { initials, risoFor } from "@tunemate/core/format";
import { Text } from "./Text";

/** A member's photo, or their initials in the riso ink pair the website picks for them. */
export function Avatar({ name, url, size = 44, seed }: { name: string; url: string | null; size?: number; seed?: string }) {
  const frame = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} style={frame} contentFit="cover" transition={150} accessibilityLabel={name} />;
  const ink = risoFor(seed ?? name);
  return (
    <View style={[frame, { backgroundColor: ink.bg, alignItems: "center", justifyContent: "center" }]} accessibilityLabel={name}>
      <Text variant="mono" weight={600} size={size * 0.34} style={{ color: ink.fg }}>
        {initials(name)}
      </Text>
    </View>
  );
}
