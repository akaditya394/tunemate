/**
 * The native theme, from the same tokens as the website (packages/core/src/tokens/print).
 * One ink: hot pink on black at night, black on pink paper by day. Artwork is printed in it (see Print.tsx). Change a token there and both apps follow.
 */
import { useColorScheme } from "react-native";
import { rgba, type ThemeName } from "@tunemate/core/tokens";
import { onPrintInk, printDay, printInk, printNight } from "@tunemate/core/tokens/print";
import { useSettings } from "@/state/settings";

/** Font files loaded at startup (see app/_layout.tsx). */
const fontFiles = {
  400: "SchibstedGrotesk_400Regular",
  500: "SchibstedGrotesk_500Medium",
  600: "SchibstedGrotesk_600SemiBold",
  700: "SchibstedGrotesk_700Bold",
  800: "SchibstedGrotesk_800ExtraBold",
} as const;

/** Headlines: Anybody at its widest and heaviest (SIL Open Font License), the website's display face. */
export const MAST = "Anybody-Mast";

/** Android ignores fontWeight on custom fonts, so each weight is its own family. */
export function font(weight = 400): string {
  return fontFiles[weight >= 750 ? 800 : weight >= 650 ? 700 : weight >= 550 ? 600 : weight >= 450 ? 500 : 400];
}

function build(name: ThemeName) {
  const p = name === "night" ? printNight : printDay;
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
      accent: rgba(printInk[name]),
      onAccent: rgba(onPrintInk[name]),
      accentWash: rgba(printInk[name], 0.16),
      danger: rgba(p.risoRedDark),
      dangerWash: rgba(p.risoRedDark, 0.12),
      green: rgba(p.risoGreen),
    },
  };
}

export type Theme = ReturnType<typeof build>;
const themes: Record<ThemeName, Theme> = { night: build("night"), day: build("day") };

export function useTheme(): Theme {
  const mode = useSettings((s) => s.theme);
  const system = useColorScheme();
  return themes[mode === "system" ? (system === "light" ? "day" : "night") : mode];
}
