/**
 * The native theme, from the same tokens as the website (packages/core/src/tokens/stage).
 * Neutral pages; colour comes from artwork (see Light.tsx). Change a token there and both apps follow.
 */
import { useColorScheme } from "react-native";
import { rgba, type Rgb, type ThemeName } from "@tunemate/core/tokens";
import { accent, glowAlpha, onAccent, stageDay, stageNight } from "@tunemate/core/tokens/stage";
import { useSettings } from "@/state/settings";

/** Font files loaded at startup (see app/_layout.tsx). */
const fontFiles = {
  400: "SchibstedGrotesk_400Regular",
  500: "SchibstedGrotesk_500Medium",
  600: "SchibstedGrotesk_600SemiBold",
  700: "SchibstedGrotesk_700Bold",
  800: "SchibstedGrotesk_800ExtraBold",
} as const;

/** Android ignores fontWeight on custom fonts, so each weight is its own family. */
export function font(weight = 400): string {
  return fontFiles[weight >= 750 ? 800 : weight >= 650 ? 700 : weight >= 550 ? 600 : weight >= 450 ? 500 : 400];
}

function build(name: ThemeName) {
  const p = name === "night" ? stageNight : stageDay;
  return {
    name,
    night: name === "night",
    c: {
      paper: rgba(p.paper),
      /** Panels and sheets. */
      raised: rgba(p.paperLight),
      ink: rgba(p.ink),
      soft: rgba(p.inkSoft),
      muted: rgba(p.inkMuted),
      faint: rgba(p.inkFaint),
      /** Quiet fill for buttons, chips and bubbles; shows on any surface. */
      wash: rgba(p.ink, 0.1),
      line: rgba(p.line, p.lineAlpha),
      accent: rgba(accent[name]),
      onAccent: rgba(onAccent[name]),
      accentWash: rgba(accent[name], 0.16),
      danger: rgba(p.risoRedDark),
      dangerWash: rgba(p.risoRedDark, 0.12),
      green: rgba(p.risoGreen),
    },
    /** The page colour at any strength, for fades. */
    paper: (a: number) => rgba(p.paper, a),
    /** A person's, tape's or page's own light, as strong as text on top of it allows. */
    glow: (g: Rgb, share = 1) => rgba(g, glowAlpha[name] * share),
  };
}

export type Theme = ReturnType<typeof build>;
const themes: Record<ThemeName, Theme> = { night: build("night"), day: build("day") };

/** Corner radii: covers are nearly square, panels a little rounder, controls are pills. */
export const radius = { art: 6, panel: 14, field: 14, pill: 999 } as const;

export function useTheme(): Theme {
  const mode = useSettings((s) => s.theme);
  const system = useColorScheme();
  return themes[mode === "system" ? (system === "light" ? "day" : "night") : mode];
}
