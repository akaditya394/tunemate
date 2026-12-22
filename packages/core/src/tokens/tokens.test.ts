import { describe, expect, it } from "vitest";
import { paletteVars, shadowCss, shadows } from "./index";
import { stageDay, stageNight } from "./stage";

// Contrast is checked in stage.test.ts, next to the colours.
describe("design tokens", () => {
  it("emits the same variable names for both palettes", () => {
    expect(Object.keys(paletteVars(stageDay))).toEqual(Object.keys(paletteVars(stageNight)));
    expect(paletteVars(stageNight)["--line-a"]).toBe(String(stageNight.lineAlpha));
  });

  it("formats shadows as CSS", () => {
    expect(shadowCss(shadows.lift)).toBe("0 18px 40px -22px rgb(0 0 0 / 0.55)");
  });
});
