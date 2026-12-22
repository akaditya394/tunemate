import { Image } from "expo-image";
import { use } from "react";
import { View } from "react-native";
import { initials } from "@tunemate/core/format";
import { pairOf } from "@tunemate/core/tokens/tiles";
import { Text } from "./Text";
import { PairContext, useTheme } from "./theme";

/** A member: round, so people never look like covers. Their photo, or initials in their own colours (`seed`: their id). */
export function Avatar({ name, url, size = 48, seed }: { name: string; url: string | null; size?: number; seed: string }) {
  const { poster } = use(PairContext);
  const t = useTheme(pairOf(seed));
  // On a poster their own colour would vanish into it, so it's their letters on black.
  const [fill, letters] = poster ? [t.c.black, t.c.pop] : [t.c.pop, t.c.black];
  const frame = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={{ uri: url }} style={frame} contentFit="cover" transition={150} accessibilityLabel={name} />;
  return (
    <View style={[frame, { backgroundColor: fill, alignItems: "center", justifyContent: "center" }]} accessibilityLabel={name}>
      <Text variant="title" weight={800} size={size * 0.36} maxFontSizeMultiplier={1} style={{ color: letters }}>
        {initials(name)}
      </Text>
    </View>
  );
}
