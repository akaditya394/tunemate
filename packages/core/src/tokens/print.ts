/**
 * The website's look: everything printed in one ink. By night it's hot pink on black; by day it's black on pink paper.
 * Album covers are printed in the same ink and come up in full colour when you touch or play them.
 */
import type { Palette, Rgb, ThemeName } from "./index";

export const PINK: Rgb = [255, 98, 146];
export const PAPER_PINK: Rgb = [255, 160, 188];
export const BLACK: Rgb = [10, 7, 8];

export const printDay: Palette = {
  paper: PAPER_PINK,
  paperLight: [255, 178, 201],
  paperDark: [244, 141, 171],
  paperBright: [255, 196, 214],
  ink: BLACK,
  inkSoft: [48, 18, 28],
  inkMuted: [78, 28, 44],
  inkFaint: [128, 58, 80],
  rule: [10, 7, 8],
  line: [10, 7, 8],
  lineAlpha: 0.85,
  risoRed: [140, 0, 24],
  risoRedDark: [112, 0, 20],
  risoBlue: BLACK,
  risoYellow: [255, 196, 214],
  risoGreen: BLACK,
  risoPink: PINK,
};

export const printNight: Palette = {
  paper: BLACK,
  paperLight: [28, 17, 21],
  paperDark: [46, 27, 34],
  paperBright: [58, 34, 43],
  ink: [255, 232, 238],
  inkSoft: [232, 198, 208],
  inkMuted: [196, 152, 166],
  inkFaint: [138, 98, 111],
  rule: [92, 38, 55],
  line: PINK,
  lineAlpha: 0.42,
  risoRed: [255, 184, 92],
  risoRedDark: [255, 184, 92],
  risoBlue: PINK,
  risoYellow: [255, 184, 92],
  risoGreen: [255, 232, 238],
  risoPink: PINK,
};

/** The ink itself: headlines, bars, buttons and marks. */
export const printInk: Record<ThemeName, Rgb> = { day: BLACK, night: PINK };
export const onPrintInk: Record<ThemeName, Rgb> = { day: PAPER_PINK, night: BLACK };
/** What the white parts of a cover come out as. */
export const printTint: Record<ThemeName, Rgb> = { day: PAPER_PINK, night: PINK };
