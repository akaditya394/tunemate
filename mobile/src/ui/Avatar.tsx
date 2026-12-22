import { Image } from "expo-image";
import { View } from "react-native";
import { initials } from "@tunemate/core/format";
import { rgba } from "@tunemate/core/tokens";
import { glowFor } from "@tunemate/core/tokens/stage";
import { Text } from "./Text";

/** A member: round, so people never look like covers. Their photo, or initials on their own light. */
export function Avatar({ name, url, size = 48, seed }: { name: string; url: string | null; size?: number; seed?: string }) {
  const frame = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} style={frame} contentFit="cover" transition={150} accessibilityLabel={name} />;
  return (
    <View style={[frame, { backgroundColor: rgba(glowFor(seed ?? name)), alignItems: "center", justifyContent: "center" }]} accessibilityLabel={name}>
      <Text variant="title" size={size * 0.36} tone="white" maxFontSizeMultiplier={1}>
        {initials(name)}
      </Text>
    </View>
  );
}
