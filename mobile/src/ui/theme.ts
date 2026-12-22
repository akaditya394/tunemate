/**
 * The native theme, from the same tokens as the website (packages/core/src/tokens/tiles). Change a token there and both apps follow.
 * Quiet pages with loud colour pairs on them. Each section has a pair, and so does each person, playlist and mixtape (pairOf).
 * Inside a <Pair> the accent is that pair's; inside a poster everything is black on the pair's bright colour, in both themes.
 */
import { createContext, use } from "react";
import { useColorScheme } from "react-native";
import { rgba, type ThemeName } from "@tunemate/core/tokens";
import { onPoster, PAIRS, TILE_BLACK, tileDay, tileNight } from "@tunemate/core/tokens/tiles";
import { useSettings } from "@/state/settings";

/** Font files loaded at startup (see app/_layout.tsx). */
const fontFiles = {
  400: "SchibstedGrotesk_400Regular",
  500: "SchibstedGrotesk_500Medium",
  600: "SchibstedGrotesk_600SemiBold",
  700: "SchibstedGrotesk_700Bold",
  800: "SchibstedGrotesk_800ExtraBold",
} as const;

/** Headlines: Anybody, narrow and at its heaviest (SIL Open Font License), the website's display face. */
export const MAST = "Anybody-Narrow";

/** Android ignores fontWeight on custom fonts, so each weight is its own family. */
export function font(weight = 400): string {
  return fontFiles[weight >= 750 ? 800 : weight >= 650 ? 700 : weight >= 550 ? 600 : weight >= 450 ? 500 : 400];
}

/** Each section's pair, as on the website. */
export const SECTION = { people: 0, discover: 1, playlists: 2, taste: 3, chats: 4 } as const;

function build(name: ThemeName, pair: number, poster: boolean) {
  const night = name === "night";
  const p = night ? tileNight : tileDay;
  const { deep, pop } = PAIRS[pair]!;
  const page = {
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
    accent: rgba(night ? pop : deep),
    onAccent: rgba(night ? TILE_BLACK : [255, 255, 255]),
    accentWash: rgba(night ? pop : deep, 0.16),
    danger: rgba(p.risoRedDark),
    dangerWash: rgba(p.risoRedDark, 0.12),
    green: rgba(p.risoGreen),
    /** The two halves of the pair, for patterns and posters. */
    deep: rgba(deep),
    pop: rgba(pop),
    /** Goes on `pop`, in both themes. */
    black: rgba(TILE_BLACK),
  };
  const { black } = page;
  const onPop: typeof page = {
    ...page,
    paper: page.pop,
    raised: page.pop,
    ink: black,
    soft: rgba(onPoster.soft),
    muted: rgba(onPoster.muted),
    faint: rgba(onPoster.muted),
    wash: rgba(onPoster.ink, 0.1),
    line: rgba(onPoster.ink, 0.8),
    accent: black,
    onAccent: page.pop,
    accentWash: rgba(onPoster.ink, 0.16),
    danger: rgba(onPoster.danger),
    dangerWash: rgba(onPoster.danger, 0.12),
    green: black,
  };
  return { name, night, pair, c: poster ? onPop : page };
}

export type Theme = ReturnType<typeof build>;
const made = new Map<string, Theme>();
function themeFor(name: ThemeName, pair: number, poster: boolean): Theme {
  const key = `${name}${pair}${poster}`;
  let t = made.get(key);
  if (!t) made.set(key, (t = build(name, pair, poster)));
  return t;
}

/** Which pair this part of the app is in. Set it with <Pair> or <Poster> (ui/Wall). */
export const PairContext = createContext<{ pair: number; poster: boolean }>({ pair: SECTION.people, poster: false });

/** `pair` reads another pair's page colours: for a screen that needs them outside its own <Screen>, and the tab bar. */
export function useTheme(pair?: number): Theme {
  const mode = useSettings((s) => s.theme);
  const system = useColorScheme();
  const here = use(PairContext);
  const name = mode === "system" ? (system === "light" ? "day" : "night") : mode;
  return pair === undefined ? themeFor(name, here.pair, here.poster) : themeFor(name, pair, false);
}
