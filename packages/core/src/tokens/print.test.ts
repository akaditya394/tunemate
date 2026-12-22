import { describe, expect, it } from "vitest";
import type { Rgb } from "./index";
import { onPrintInk, printDay, printInk, printNight } from "./print";

const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Rgb, b: Rgb) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

describe("print tokens", () => {
  for (const [name, p] of [["day", printDay], ["night", printNight]] as const) {
    it(`${name}: text reads on every surface`, () => {
      for (const bg of [p.paper, p.paperLight, p.paperDark]) {
        for (const fg of [p.ink, p.inkSoft, p.inkMuted, p.risoRedDark]) expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
      }
      expect(ratio(printInk[name], p.paper)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(onPrintInk[name], printInk[name])).toBeGreaterThanOrEqual(4.5);
    });
  }
});
