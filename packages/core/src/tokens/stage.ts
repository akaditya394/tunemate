/**
 * TuneMate's look, on the website and in the app: near-black (or white), neutral, and lit by the artwork on the page. Colour comes from
 * covers and from each person's light, not from the interface.
 */
import type { MixtapeTheme } from "../community/shared";
import type { Palette, Rgb, ThemeName } from "./index";

export const stageDay: Palette = {
  paper: [255, 255, 255],
  paperLight: [245, 245, 245],
  paperDark: [232, 232, 233],
  paperBright: [255, 255, 255],
  ink: [15, 15, 16],
  inkSoft: [52, 52, 55],
  inkMuted: [88, 88, 92],
  inkFaint: [132, 132, 136],
  rule: [222, 222, 224],
  line: [15, 15, 16],
  lineAlpha: 0.12,
  risoRed: [229, 67, 45],
  risoRedDark: [176, 27, 18],
  risoBlue: [39, 56, 196],
  risoYellow: [245, 213, 58],
  risoGreen: [14, 104, 77],
  risoPink: [246, 180, 204],
};

export const stageNight: Palette = {
  paper: [10, 10, 11],
  paperLight: [25, 25, 27],
  paperDark: [36, 36, 39],
  paperBright: [44, 44, 48],
  ink: [255, 255, 255],
  inkSoft: [214, 214, 217],
  inkMuted: [170, 170, 175],
  inkFaint: [120, 120, 126],
  rule: [44, 44, 48],
  line: [255, 255, 255],
  lineAlpha: 0.12,
  risoRed: [229, 67, 45],
  risoRedDark: [255, 150, 130],
  risoBlue: [160, 172, 255],
  risoYellow: [245, 213, 58],
  risoGreen: [98, 200, 150],
  risoPink: [246, 180, 204],
};

/** TuneMate's own red, for scores, links and marks on plain paper. Everything else takes its colour from artwork. */
export const accent: Record<ThemeName, Rgb> = { day: [196, 44, 22], night: [255, 118, 94] };
export const onAccent: Record<ThemeName, Rgb> = { day: [255, 255, 255], night: [32, 6, 2] };

/** The light a page or a person gives off when there's no artwork to take it from. */
export type Glow = Rgb;
export const ROSE: Glow = [190, 62, 92];
export const MOSS: Glow = [64, 122, 74];
export const AMBER: Glow = [188, 126, 30];
export const SEA: Glow = [24, 124, 130];
export const EMBER: Glow = [200, 74, 38];
export const SKY: Glow = [66, 126, 168];
export const WINE: Glow = [138, 34, 54];
export const CLAY: Glow = [150, 96, 72];

export const GLOWS: readonly Glow[] = [MOSS, AMBER, SEA, EMBER, SKY, WINE, CLAY, ROSE];

/** How strongly a glow tints what's behind text, at most. Kept low enough that ink always reads (see the test). */
export const glowAlpha: Record<ThemeName, number> = { day: 0.24, night: 0.5 };

export type Room = "people" | "discover" | "songs" | "taste" | "chats" | "me";
export const rooms: Record<Room, Glow> = { people: ROSE, discover: AMBER, songs: SEA, taste: MOSS, chats: EMBER, me: SKY };

/** The same person (or song) always gets the same light. */
export function glowFor(seed: string): Glow {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return GLOWS[h % GLOWS.length]!;
}

const TAPE: Record<MixtapeTheme, Glow> = { reminds_me_of_you: ROSE, two_am: SEA, define_me: AMBER, underrated: MOSS, long_drive: EMBER, life_movie: CLAY };

/** Every mixtape theme has its own light. */
export const tapeGlow = (theme: string): Glow => TAPE[theme as MixtapeTheme] ?? ROSE;
