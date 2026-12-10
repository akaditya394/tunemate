import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { day, fixed, glassVars, night, paletteVars, radii, shadowCss, shadows } from "./packages/core/src/tokens";

// Printed inserts (solid riso blocks) keep the day palette inside them at night.
const PRINTED_INSERTS = '.dark :is([class~="bg-riso-red"], [class~="bg-riso-blue"], [class~="bg-riso-yellow"], [class~="bg-riso-green"], [class~="bg-riso-pink"])';

export default {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Printed-zine palette: warm paper, soot ink, and riso inks. Values come from the shared tokens
        // (packages/core/src/tokens) as CSS variables so dark mode can swap them; `cream` stays light.
        paper: {
          DEFAULT: "rgb(var(--paper) / <alpha-value>)",
          light: "rgb(var(--paper-light) / <alpha-value>)",
          dark: "rgb(var(--paper-dark) / <alpha-value>)",
          bright: "rgb(var(--paper-bright) / <alpha-value>)",
        },
        ink: {
          DEFAULT: "rgb(var(--ink) / <alpha-value>)",
          soft: "rgb(var(--ink-soft) / <alpha-value>)",
          muted: "rgb(var(--ink-muted) / <alpha-value>)",
          faint: "rgb(var(--ink-faint) / <alpha-value>)",
        },
        riso: {
          red: "rgb(var(--riso-red) / <alpha-value>)",
          redDark: "rgb(var(--riso-red-dark) / <alpha-value>)",
          blue: "rgb(var(--riso-blue) / <alpha-value>)",
          yellow: "rgb(var(--riso-yellow) / <alpha-value>)",
          green: "rgb(var(--riso-green) / <alpha-value>)",
          pink: "rgb(var(--riso-pink) / <alpha-value>)",
        },
        cream: fixed.cream,
        // Borders and hard offset shadows (see --rule in globals.css).
        rule: "rgb(var(--rule) / <alpha-value>)",
        // Records and overlays stay black in both themes.
        vinyl: fixed.vinyl,
      },
      // border-ink / divide-ink draw with the rule colour: ink by day, a quieter grey on black.
      borderColor: {
        ink: {
          // Ink by day; low-opacity white hairline at night (--line-a scales any /opacity modifier).
          DEFAULT: "rgb(var(--line) / calc(<alpha-value> * var(--line-a, 1)))",
          soft: "rgb(var(--ink-soft) / <alpha-value>)",
          muted: "rgb(var(--ink-muted) / <alpha-value>)",
          faint: "rgb(var(--ink-faint) / <alpha-value>)",
        },
      },
      transitionTimingFunction: {
        // Quick start, soft landing: used for every hover, press and entrance.
        out: "cubic-bezier(.22,1,.36,1)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Impact", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        hand: ["var(--font-hand)", "cursive"],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        spin: {
          to: { transform: "rotate(360deg)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        stamp: {
          "0%": { opacity: "0", transform: "scale(1.6) rotate(-14deg)" },
          "60%": { opacity: "1", transform: "scale(0.94) rotate(-6deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(-6deg)" },
        },
        // Page entrance: a short rise with a soft focus pull.
        "page-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "none" },
        },
        // Save / like feedback.
        pop: {
          "0%": { transform: "scale(1)" },
          "35%": { transform: "scale(1.28)" },
          "65%": { transform: "scale(0.94)" },
          "100%": { transform: "scale(1)" },
        },
        // Bars and meters filling from zero.
        "grow-x": { "0%": { transform: "scaleX(0)" }, "100%": { transform: "scaleX(1)" } },
        "grow-y": { "0%": { transform: "scaleY(0)" }, "100%": { transform: "scaleY(1)" } },
        // SVG arcs drawing in (set stroke-dasharray/offset on the element).
        draw: { "0%": { strokeDashoffset: "var(--draw-from, 400)" }, "100%": { strokeDashoffset: "var(--draw-to, 0)" } },
        // Artwork and reveals: unmask from the bottom.
        reveal: {
          "0%": { opacity: "0", clipPath: "inset(18% 0 0 0)", transform: "translateY(12px) scale(0.985)" },
          "100%": { opacity: "1", clipPath: "inset(0 0 0 0)", transform: "none" },
        },
        "zoom-in": {
          "0%": { opacity: "0", transform: "scale(0.92)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      // Entrances fill "backwards" only: each ends at the element's resting state, and a retained transform
      // (even an identity one) would make the element a containing block that traps fixed-position dialogs.
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(.22,1,.36,1) backwards",
        "fade-in": "fade-in 0.3s cubic-bezier(.22,1,.36,1) both",
        shimmer: "shimmer 1.6s linear infinite",
        marquee: "marquee 38s linear infinite",
        "spin-slow": "spin 3.2s linear infinite",
        stamp: "stamp 0.5s cubic-bezier(.2,.7,.2,1) both",
        "page-in": "page-in 0.45s cubic-bezier(.22,1,.36,1) backwards",
        pop: "pop 0.45s cubic-bezier(.22,1,.36,1)",
        "grow-x": "grow-x 0.9s cubic-bezier(.22,1,.36,1) backwards",
        "grow-y": "grow-y 0.9s cubic-bezier(.22,1,.36,1) backwards",
        draw: "draw 1.1s cubic-bezier(.22,1,.36,1) both",
        reveal: "reveal 0.7s cubic-bezier(.22,1,.36,1) backwards",
        "zoom-in": "zoom-in 0.35s cubic-bezier(.22,1,.36,1) backwards",
        "spin-record": "spin 6s linear infinite",
      },
      boxShadow: {
        // Soft depth for raised cards and artwork (no hard edges).
        lift: shadowCss(shadows.lift),
        art: shadowCss(shadows.art),
      },
      borderRadius: {
        // Component radii: cards, controls and artwork.
        card: `${radii.card}px`,
        control: `${radii.control}px`,
        art: `${radii.art}px`,
      },
    },
  },
  plugins: [
    // Theme colours as CSS variables, generated from the shared tokens (day on :root, night on .dark).
    plugin(({ addBase }) => {
      addBase({ [`:root, ${PRINTED_INSERTS}`]: paletteVars(day) });
      addBase({ ".dark": { ...paletteVars(night), ...glassVars() } });
    }),
  ],
} satisfies Config;
