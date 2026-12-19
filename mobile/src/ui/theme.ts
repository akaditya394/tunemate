/**
 * The native theme, built from the same tokens as the website (packages/core/src/tokens).
 * Change a token there and both apps follow.
 */
import { useColorScheme } from "react-native";
import { fixed, glass, motion, palettes, radii, rgba, space, type Palette, type ThemeName } from "@tunemate/core/tokens";
import { useSettings } from "@/state/settings";

/** Font files loaded at startup (see app/_layout.tsx). */
export const fontFiles = {
  400: "FamiljenGrotesk_400Regular",
  500: "FamiljenGrotesk_500Medium",
  600: "FamiljenGrotesk_600SemiBold",
  700: "FamiljenGrotesk_700Bold",
} as const;

/** Android ignores fontWeight on custom fonts, so each weight is its own family. */
export function font(weight = 400): string {
  return fontFiles[weight >= 650 ? 700 : weight >= 550 ? 600 : weight >= 450 ? 500 : 400];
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
    /** Quiet button fill that shows on any surface. */
    wash: rgba(p.ink, 0.1),
    rule: rgba(p.rule),
    line: rgba(p.line, p.lineAlpha),
    red: rgba(p.risoRed),
    redDark: rgba(p.risoRedDark),
    blue: rgba(p.risoBlue),
    yellow: rgba(p.risoYellow),
    green: rgba(p.risoGreen),
    pink: rgba(p.risoPink),
    /** Coloured blocks look the same in both themes; text on them is `vinyl`, or `cream` on blue. */
    block: { red: rgba(palettes.night.risoRed), blue: rgba(palettes.day.risoBlue), yellow: rgba(p.risoYellow), green: rgba(palettes.night.risoGreen), pink: rgba(palettes.day.risoPink) },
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
