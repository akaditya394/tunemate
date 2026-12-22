import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "./Text";
import { useTheme } from "./theme";

/** Pictures cut into strips: the website's mark. */
export function Mark({ size = 20, color }: { size?: number; color?: string }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Path d="M0 0h6v20H0zM7.300 8h6v20h-6zM14.700 0h6v20h-6zM22 8h6v20h-6z" fill={color ?? t.c.accent} />
    </Svg>
  );
}

export function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }} accessible accessibilityLabel="TuneMate">
      <Mark />
      <Text variant="display" size={17} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        TuneMate
      </Text>
    </View>
  );
}
