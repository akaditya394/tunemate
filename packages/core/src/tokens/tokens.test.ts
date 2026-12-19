import { describe, expect, it } from "vitest";
import { day, glass, glassVars, night, paletteVars, shadowCss, shadows, type Rgb } from "./index";

const lum = ([r, g, b]: Rgb) => {
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("design tokens", () => {
  it("keeps night near-black, with dark text readable on the coral buttons", () => {
    expect(lum(night.paper)).toBeLessThan(0.01);
    expect(contrast([27, 25, 21], night.risoRed)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps body text readable (WCAG AA 4.5:1) in both themes", () => {
    expect(contrast(night.ink, night.paper)).toBeGreaterThanOrEqual(7);
    expect(contrast(night.inkMuted, night.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(night.inkMuted, night.paperLight)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(night.inkFaint, night.paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(day.ink, day.paper)).toBeGreaterThanOrEqual(7);
    expect(contrast(day.inkMuted, day.paper)).toBeGreaterThanOrEqual(4.5);
  });

  it("emits the same variable names for both palettes", () => {
    expect(Object.keys(paletteVars(day))).toEqual(Object.keys(paletteVars(night)));
    expect(paletteVars(night)["--line-a"]).toBe(String(night.lineAlpha));
  });

  it("emits every glass variable the stylesheet reads", () => {
    const vars = glassVars();
    for (const tier of Object.keys(glass)) {
      for (const part of ["bg", "border", "blur", "sat", "hi", "sheen"]) expect(vars[`--g-${tier}-${part}`]).toBeTruthy();
    }
    // Panels are solid, so text never sits on whatever scrolls behind.
    for (const tier of Object.values(glass)) expect(tier.fill).toBe(1);
    expect(vars["--g-raised-hover-bg"]).toBe("rgb(255 255 255 / 0.11)");
  });

  it("formats shadows as CSS", () => {
    expect(shadowCss(shadows.lift)).toBe("0 18px 40px -22px rgb(0 0 0 / 0.55)");
  });
});
