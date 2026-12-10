import { useEffect } from "react";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { fixed } from "@tunemate/core/tokens";

/** The TuneMate record. Spins slowly when `spin` is set (loading, the login header). */
export function Vinyl({ size = 40, spin = false }: { size?: number; spin?: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (spin) r.value = withRepeat(withTiming(360, { duration: 6000, easing: Easing.linear }), -1, false);
  }, [spin, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg viewBox="0 0 40 40" width={size} height={size}>
        <Circle cx={20} cy={20} r={19} fill={fixed.vinyl} />
        <Circle cx={20} cy={20} r={14} fill="none" stroke="#ffffff" strokeOpacity={0.08} />
        <Circle cx={20} cy={20} r={7} fill={fixed.selection} />
        <Circle cx={20} cy={20} r={1.5} fill={fixed.vinyl} />
      </Svg>
    </Animated.View>
  );
}
