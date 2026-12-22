import { describe, expect, it } from "vitest";
import { paletteVars, shadowCss, shadows } from "./index";
import { tileDay, tileNight } from "./tiles";

// Contrast is checked in tiles.test.ts, next to the colours.
describe("design tokens", () => {
  it("emits the same variable names for both palettes", () => {
    expect(Object.keys(paletteVars(tileDay))).toEqual(Object.keys(paletteVars(tileNight)));
    expect(paletteVars(tileNight)["--line-a"]).toBe(String(tileNight.lineAlpha));
  });

  it("formats shadows as CSS", () => {
    expect(shadowCss(shadows.lift)).toBe("0 18px 40px -22px rgb(0 0 0 / 0.55)");
  });
});
