/** Night only: soft pools of riso ink behind the glass, the same placement as the website. */
import { StyleSheet, View } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { ambient } from "@tunemate/core/tokens";
import { useTheme } from "./theme";

export function Ambient() {
  const t = useTheme();
  if (!t.night) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          {ambient.map((a, i) => (
            <RadialGradient key={i} id={`amb${i}`} cx={`${a.x}%`} cy={`${a.y}%`} r="60%" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={`rgb(${a.color.join(",")})`} stopOpacity={a.alpha} />
              <Stop offset="1" stopColor={`rgb(${a.color.join(",")})`} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {ambient.map((_, i) => (
          <Rect key={i} x="0" y="0" width="100%" height="100%" fill={`url(#amb${i})`} />
        ))}
      </Svg>
    </View>
  );
}
