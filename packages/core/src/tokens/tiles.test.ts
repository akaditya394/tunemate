import { describe, expect, it } from "vitest";
import type { Rgb } from "./index";
import { onPoster, pairOf, PAIRS, tileDay, tileNight, weave } from "./tiles";

const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Rgb, b: Rgb) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

describe("tile tokens", () => {
  for (const [name, p] of [["day", tileDay], ["night", tileNight]] as const) {
    it(`${name}: text reads on every surface`, () => {
      for (const bg of [p.paper, p.paperLight]) for (const fg of [p.ink, p.inkSoft, p.inkMuted, p.risoRedDark, p.risoGreen]) expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it("every pair reads as a poster, a button and an accent", () => {
    for (const { deep, pop } of PAIRS) {
      for (const fg of Object.values(onPoster)) expect(ratio(fg, pop)).toBeGreaterThanOrEqual(4.5);
      for (const bg of [[255, 255, 255] as const, tileDay.paper]) expect(ratio(deep, bg)).toBeGreaterThanOrEqual(4.5);
      for (const bg of [tileNight.paper, tileNight.paperLight]) expect(ratio(pop, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("patterns", () => {
  it("are the same every time, and differ between people", () => {
    expect(weave("a1b2")).toEqual(weave("a1b2"));
    const many = new Set(Array.from({ length: 200 }, (_, i) => weave(`person-${i}`).join()));
    expect(many.size).toBeGreaterThan(60);
    expect(new Set(Array.from({ length: 200 }, (_, i) => pairOf(`person-${i}`))).size).toBe(PAIRS.length);
  });
  it("draws scores as rows, including the ends of the scale", () => {
    const [none, all] = weave("x", { rows: 2, scores: [0, 100] });
    expect(none).toBe("");
    expect(all).toMatch(/^M/);
  });
});
