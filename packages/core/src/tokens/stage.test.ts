import { describe, expect, it } from "vitest";
import type { Rgb, ThemeName } from "./index";
import { accent, glowAlpha, glowFor, GLOWS, onAccent, stageDay, stageNight } from "./stage";

const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
const over = (top: Rgb, a: number, under: Rgb): Rgb => top.map((v, i) => v * a + under[i]! * (1 - a)) as unknown as Rgb;
const themes = { day: stageDay, night: stageNight } as const;

describe("stage tokens", () => {
  for (const t of ["day", "night"] as ThemeName[]) {
    const p = themes[t];
    it(`${t}: text reads on every surface`, () => {
      for (const bg of [p.paper, p.paperLight]) {
        for (const fg of [p.ink, p.inkSoft, p.inkMuted, accent[t], p.risoRedDark]) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(onAccent[t], accent[t])).toBeGreaterThanOrEqual(4.5);
    });
    it(`${t}: main text reads on the strongest glow`, () => {
      for (const g of GLOWS) for (const fg of [p.ink, p.inkSoft]) expect(contrast(fg, over(g, glowAlpha[t], p.paper))).toBeGreaterThanOrEqual(4.5);
    });
  }
  it("gives a person the same glow every time", () => {
    expect(glowFor("abc")).toBe(glowFor("abc"));
  });
});
