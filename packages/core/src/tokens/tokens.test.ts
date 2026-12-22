import { describe, expect, it } from "vitest";
import { paletteVars, shadowCss, shadows } from "./index";
import { printDay, printNight } from "./print";

// Contrast is checked in print.test.ts, next to the colours.
describe("design tokens", () => {
  it("emits the same variable names for both palettes", () => {
    expect(Object.keys(paletteVars(printDay))).toEqual(Object.keys(paletteVars(printNight)));
    expect(paletteVars(printNight)["--line-a"]).toBe(String(printNight.lineAlpha));
  });

  it("formats shadows as CSS", () => {
    expect(shadowCss(shadows.lift)).toBe("0 18px 40px -22px rgb(0 0 0 / 0.55)");
  });
});
