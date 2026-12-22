/**
 * Pictures printed in the app's one ink, as on the website: a cover photocopied hard and grainy, then inked pink.
 * Two or more covers are cut into upright strips and spliced, so two people's music makes one picture.
 *
 * It's all colour-matrix filters, which React Native runs on every Android version we support (blend modes need 10+).
 * The copy and the ink are two nested layers, because each has to clip to black and white before the next begins.
 */
import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { Image as Tile, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import type { ThemeName } from "@tunemate/core/tokens";
import grain from "@/art/grain.png";
import { useTheme } from "./theme";

type Step = Partial<Record<"grayscale" | "brightness" | "contrast" | "sepia" | "saturate", number>> & { hueRotate?: string };
/**
 * Steps in the order they should happen. React Native's Android code applies a list of colour filters last to first
 * (FilterHelper.kt builds it with ColorMatrix.preConcat), so Android gets it backwards: check that when upgrading.
 * The browser preview takes a CSS string.
 */
const filter = (steps: Step[]) => {
  if (Platform.OS === "web") return steps.flatMap((s) => Object.entries(s).map(([k, v]) => `${k === "hueRotate" ? "hue-rotate" : k}(${v})`)).join(" ") as unknown as ViewStyle["filter"];
  return (Platform.OS === "android" ? [...steps].reverse() : steps) as ViewStyle["filter"];
};

/** Turns white into the page's print colour (printTint in the core tokens) and leaves black black. */
const INK: Record<ThemeName, ViewStyle["filter"]> = {
  night: filter([{ brightness: 0.4 }, { sepia: 1 }, { hueRotate: "-69.5deg" }, { saturate: 3.52 }, { brightness: 1.087 }]),
  day: filter([{ brightness: 0.4 }, { sepia: 1 }, { hueRotate: "-68.5deg" }, { saturate: 1.58 }, { brightness: 1.469 }]),
};
const COPY = filter([{ grayscale: 1 }, { brightness: 1.5 }, { contrast: 1.7 }]);
const SOFT_COPY = filter([{ grayscale: 1 }, { brightness: 1.3 }, { contrast: 1.25 }]);
const PLAIN = filter([]);

const YT = /^https:\/\/i\.ytimg\.com\/vi\/([\w-]{6,})\//;
/** The large version of a YouTube cover, when the video has one. */
export const largeArt = (url?: string | null) => {
  const id = url?.match(YT)?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/hq720.jpg` : null;
};

/** Prints whatever is inside it. `off` shows it in its own colours. */
export function Inked({ off, hard, style, children }: { off?: boolean; hard?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[style, { filter: off ? PLAIN : INK[t.name] }]}>
      <View style={[StyleSheet.absoluteFill, { filter: off ? PLAIN : hard ? COPY : SOFT_COPY }]}>{children}</View>
    </View>
  );
}

/** One cover filling a box, moved left by `shift`. YouTube's wide pictures are the square cover with bars, so only the middle is used. */
function Sheet({ url, width, height, shift }: { url: string; width: number; height: number; shift: number }) {
  const [sharp, setSharp] = useState(false);
  const side = Math.max(width, height);
  const big = largeArt(url);
  const wide = side * (16 / 9);
  const box = (w: number) => ({ position: "absolute", width: w, height: side, left: (width - w) / 2 - shift, top: (height - side) / 2 }) as const;
  return (
    <>
      <Image source={{ uri: url }} style={box(side)} contentFit="cover" transition={0} accessible={false} />
      {big ? (
        // YouTube answers a missing size with a 120px blank.
        <Image source={{ uri: big }} style={[box(wide), { opacity: sharp ? 1 : 0 }]} contentFit="cover" onLoad={(e) => e.source.width > 320 && setSharp(true)} accessible={false} />
      ) : null}
    </>
  );
}

const STRIPS = 8;

export function Print({ art, width, height, style }: { art: (string | null | undefined)[]; width: number; height: number; style?: StyleProp<ViewStyle> }) {
  const urls = [...new Set(art.filter((u): u is string => !!u))];
  if (!urls.length || !width) return null;
  const n = urls.length > 1 ? STRIPS : 1;
  const w = width / n;
  return (
    <Animated.View key={urls.join()} entering={FadeIn.duration(240)} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[{ width, height, overflow: "hidden" }, style]}>
      <Inked hard style={StyleSheet.absoluteFill}>
        {Array.from({ length: n }, (_, i) => (
          // A hair wider than its share, so no gap shows between strips.
          <View key={i} style={{ position: "absolute", top: 0, bottom: 0, left: i * w, width: w + 0.5, overflow: "hidden" }}>
            <View style={{ position: "absolute", left: 0, top: 0, width, height }}>
              <Sheet url={urls[i % urls.length]!} width={width} height={height} shift={i * w} />
            </View>
          </View>
        ))}
        <Tile source={grain} resizeMode="repeat" style={styles.grain} />
      </Inked>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grain: { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: 0.55 },
});
