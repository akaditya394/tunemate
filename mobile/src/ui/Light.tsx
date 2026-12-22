/**
 * The light on a page: covers thrown right out of focus behind the top of it, fading into the page. Its own glow sits
 * underneath, so a black cover (or none) still gives some. Two covers light it from either side, so a match is lit by
 * both people. The picture is blurred at an eighth of its size and scaled up, which keeps it cheap on slow phones.
 */
import { Image } from "expo-image";
import { useId } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { Rgb } from "@tunemate/core/tokens";
import { glowAlpha } from "@tunemate/core/tokens/stage";
import { useTheme } from "./theme";

const SCALE = 8;

/** Straight fade between colours; `across` runs left to right instead of down. */
function Fade({ stops, across }: { stops: [at: number, color: string, alpha: number][]; across?: boolean }) {
  const id = `f${useId().replace(/\W/g, "")}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2={across ? "1" : "0"} y2={across ? "0" : "1"}>
          {stops.map(([at, color, alpha]) => (
            <Stop key={at} offset={at} stopColor={color} stopOpacity={alpha} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** Drawn a little past its box, because a blur goes dark at its own edges. */
const SPILL = 40;

function Blur({ url, width, height }: { url: string; width: number; height: number }) {
  const w = width + SPILL * 2;
  const h = height + SPILL * 2;
  return <Image source={{ uri: url }} style={{ position: "absolute", left: -SPILL, top: -SPILL, width: w / SCALE, height: h / SCALE, transform: [{ scale: SCALE }], transformOrigin: "top left" }} contentFit="cover" blurRadius={7} transition={0} accessible={false} />;
}

interface Props {
  left?: string | null;
  right?: string | null;
  glow: Rgb;
  /** How far down it reaches. */
  height: number;
  /** Defaults to the width of the screen. */
  width?: number;
}

export function Light({ left, right, glow, height, width: w }: Props) {
  const t = useTheme();
  const screen = useWindowDimensions();
  const width = w ?? screen.width;
  const both = !!left && !!right && left !== right;
  const one = left ?? right;
  const color = `rgb(${glow.join(",")})`;
  const paper = t.paper(1);
  const g = glowAlpha[t.name];
  return (
    <View pointerEvents="none" style={[styles.box, { width, height }]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Fade stops={[[0, color, g], [1, color, 0]]} />
      {one ? (
        <Animated.View key={`${left}${right}`} entering={FadeIn.duration(280)} style={[StyleSheet.absoluteFill, { opacity: t.night ? 0.86 : 0.45 }]}>
          {both ? (
            <>
              <View style={[styles.half, { width: width / 2 }]}>
                <Blur url={left!} width={width / 2} height={height} />
                <Fade across stops={[[0, paper, 0], [0.4, paper, 0.12], [0.8, paper, 0.78], [1, paper, 1]]} />
              </View>
              <View style={[styles.half, { left: width / 2, width: width / 2 }]}>
                <Blur url={right!} width={width / 2} height={height} />
                <Fade across stops={[[0, paper, 1], [0.2, paper, 0.78], [0.6, paper, 0.12], [1, paper, 0]]} />
              </View>
            </>
          ) : (
            <Blur url={one} width={width} height={height} />
          )}
        </Animated.View>
      ) : null}
      {/* Holds text contrast whatever the cover is, then fades out to the page. */}
      <Fade stops={one ? [[0, paper, 0.5], [0.35, paper, 0.52], [1, paper, 1]] : [[0, paper, 0], [1, paper, 1]]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: "absolute", left: 0, top: 0, overflow: "hidden" },
  half: { position: "absolute", left: 0, top: 0, bottom: 0, overflow: "hidden" },
});
