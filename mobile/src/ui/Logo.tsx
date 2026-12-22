import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "./Text";

const STRIPS = [
  ["M0 0h6v20H0z", "#ff4a26"],
  ["M7.300 8h6v20h-6z", "#ff8be4"],
  ["M14.700 0h6v20h-6z", "#5452ff"],
  ["M22 8h6v20h-6z", "#12b368"],
] as const;

/** Four strips of colour: the website's mark. */
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      {STRIPS.map(([d, fill]) => (
        <Path key={d} d={d} fill={fill} />
      ))}
    </Svg>
  );
}

export function Logo() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }} accessible accessibilityLabel="TuneMate">
      <Mark />
      <Text variant="display" size={22} numberOfLines={1} maxFontSizeMultiplier={1.15}>
        TuneMate
      </Text>
    </View>
  );
}
