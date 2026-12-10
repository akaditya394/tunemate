import { describe, expect, it } from "vitest";
import { pickAccent, rgbToHsl } from "./color";

const px = (...colors: [number, number, number][]) => colors.flatMap(([r, g, b]) => [r, g, b, 255]);
const channels = (s: string) => s.split(" ").map(Number) as [number, number, number];

describe("pickAccent", () => {
  it("finds the vivid colour on a mostly white sleeve", () => {
    const data = px(...Array(40).fill([250, 250, 250]), ...Array(8).fill([220, 30, 30]));
    const [r, g, b] = channels(pickAccent(data)!);
    expect(r).toBeGreaterThan(g + 60);
    expect(r).toBeGreaterThan(b + 60);
  });

  it("returns null for greyscale or black art", () => {
    expect(pickAccent(px(...Array(30).fill([128, 128, 128])))).toBeNull();
    expect(pickAccent(px(...Array(30).fill([5, 5, 5])))).toBeNull();
  });

  it("keeps the glow in a soft range, never neon or near-black", () => {
    const [r, g, b] = channels(pickAccent(px(...Array(20).fill([0, 255, 0])))!);
    const [, s, l] = rgbToHsl(r / 255, g / 255, b / 255);
    expect(s).toBeLessThanOrEqual(0.76);
    expect(l).toBeGreaterThan(0.5);
    expect(l).toBeLessThan(0.62);
  });

  it("ignores transparent pixels", () => {
    const data = [255, 0, 0, 0, ...px(...Array(10).fill([30, 60, 200]))];
    const [r, , b] = channels(pickAccent(data)!);
    expect(b).toBeGreaterThan(r);
  });
});
