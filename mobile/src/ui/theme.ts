/**
 * The native theme, built from the same tokens as the website (packages/core/src/tokens).
 * Change a token there and both apps follow.
 */
import { useColorScheme } from "react-native";
import { fixed, glass, motion, palettes, radii, rgba, space, type Palette, type ThemeName } from "@tunemate/core/tokens";
import { useSettings } from "@/state/settings";

/** Font files loaded at startup (see app/_layout.tsx), by family and weight. */
export const fontFiles = {
  display: { 400: "Anton_400Regular" },
  sans: { 400: "IBMPlexSans_400Regular", 500: "IBMPlexSans_500Medium", 600: "IBMPlexSans_600SemiBold", 700: "IBMPlexSans_700Bold" },
  mono: { 400: "IBMPlexMono_400Regular", 500: "IBMPlexMono_500Medium", 600: "IBMPlexMono_600SemiBold" },
  serif: { 400: "Newsreader_400Regular_Italic" },
  hand: { 500: "Caveat_500Medium", 700: "Caveat_700Bold" },
} as const;

export type FontRole = keyof typeof fontFiles;
/** Android ignores fontWeight on custom fonts, so each weight is its own family. */
export function font(role: FontRole, weight = 400): string {
  const files = fontFiles[role] as Record<number, string>;
  const ws = Object.keys(files).map(Number);
  const best = ws.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a), ws[0]);
  return files[best];
}

function colors(p: Palette) {
  return {
    paper: rgba(p.paper),
    paperLight: rgba(p.paperLight),
    paperDark: rgba(p.paperDark),
    paperBright: rgba(p.paperBright),
    ink: rgba(p.ink),
    inkSoft: rgba(p.inkSoft),
    inkMuted: rgba(p.inkMuted),
    inkFaint: rgba(p.inkFaint),
    rule: rgba(p.rule),
    line: rgba(p.line, p.lineAlpha),
    red: rgba(p.risoRed),
    redDark: rgba(p.risoRedDark),
    blue: rgba(p.risoBlue),
    yellow: rgba(p.risoYellow),
    green: rgba(p.risoGreen),
    pink: rgba(p.risoPink),
    cream: fixed.cream,
    vinyl: fixed.vinyl,
  };
}

export interface Theme {
  name: ThemeName;
  night: boolean;
  c: ReturnType<typeof colors>;
  space: typeof space;
  radii: typeof radii;
  glass: typeof glass;
  motion: typeof motion;
}

const themes: Record<ThemeName, Theme> = {
  night: { name: "night", night: true, c: colors(palettes.night), space, radii, glass, motion },
  day: { name: "day", night: false, c: colors(palettes.day), space, radii, glass, motion },
};

export function useTheme(): Theme {
  const mode = useSettings((s) => s.theme);
  const system = useColorScheme();
  const name: ThemeName = mode === "system" ? (system === "light" ? "day" : "night") : mode;
  return themes[name];
}
