import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { channels, paletteVars, shadowCss, shadows } from "./packages/core/src/tokens";
import { accent, glowAlpha, onAccent, rooms, stageDay, stageNight, type Room } from "./packages/core/src/tokens/stage";

// Printed inserts (solid riso blocks) keep the day palette inside them at night.
const PRINTED_INSERTS = '.dark :is([class~="bg-riso-red"], [class~="bg-riso-blue"], [class~="bg-riso-yellow"], [class~="bg-riso-green"], [class~="bg-riso-pink"])';

export default {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Values come from the shared stage tokens (packages/core/src/tokens/stage.ts) as CSS variables,
        // so dark mode and each room can swap them.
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
        // The light a page, a person or a song gives off (see .stock in globals.css).
        glow: "rgb(var(--glow) / <alpha-value>)",
        accent: { DEFAULT: "rgb(var(--accent) / <alpha-value>)", on: "rgb(var(--accent-on) / <alpha-value>)" },
        cream: "#ffffff",
        // Borders and hard offset shadows (see --rule in globals.css).
        rule: "rgb(var(--rule) / <alpha-value>)",
        // Dark text on printed blocks, and overlays: the same in both themes.
        vinyl: "#0a0a0b",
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
        display: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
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
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        // Page entrance: a short rise with a soft focus pull.
        "page-in": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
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
        // A new page of light coming up.
        wipe: { "0%": { opacity: "0", transform: "translateY(10px)" } },
        // The playing bars.
        eq: { "0%, 100%": { transform: "scaleY(0.3)" }, "50%": { transform: "scaleY(1)" } },
        // Artwork dropped on the page.
        drop: { "0%": { opacity: "0", transform: "translateY(10px) scale(0.96)" } },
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
        "fade-up": "fade-up 0.28s cubic-bezier(.22,1,.36,1) backwards",
        "fade-in": "fade-in 0.3s cubic-bezier(.22,1,.36,1) both",
        shimmer: "shimmer 1.6s linear infinite",
        marquee: "marquee 38s linear infinite",
        stamp: "fade-in 0.3s cubic-bezier(.2,.7,.2,1) both",
        "page-in": "page-in 0.22s cubic-bezier(.22,1,.36,1) backwards",
        pop: "pop 0.3s cubic-bezier(.22,1,.36,1)",
        "grow-x": "grow-x 0.5s cubic-bezier(.22,1,.36,1) backwards",
        "grow-y": "grow-y 0.5s cubic-bezier(.22,1,.36,1) backwards",
        wipe: "wipe 0.45s cubic-bezier(.22,1,.36,1) backwards",
        eq: "eq 0.9s ease-in-out infinite",
        drop: "drop 0.45s cubic-bezier(.22,1,.36,1) backwards",
        draw: "draw 0.6s cubic-bezier(.22,1,.36,1) both",
        reveal: "reveal 0.4s cubic-bezier(.22,1,.36,1) backwards",
        "zoom-in": "zoom-in 0.2s cubic-bezier(.22,1,.36,1) backwards",
      },
      boxShadow: {
        // Soft depth for raised cards and artwork (no hard edges).
        lift: shadowCss(shadows.lift),
        art: shadowCss(shadows.art),
      },
      borderRadius: {
        card: "14px",
        control: "10px",
        art: "6px",
      },
    },
  },
  plugins: [
    // Theme colours as CSS variables, generated from the shared tokens (day on :root, night on .dark), plus each room's pair.
    plugin(({ addBase }) => {
      addBase({ [`:root, ${PRINTED_INSERTS}`]: paletteVars(stageDay) });
      addBase({ ".dark": paletteVars(stageNight) });
      // Green blocks carry dark text in both themes, so they use the brighter green.
      addBase({ 'html [class~="bg-riso-green"]': { "--riso-green": channels(stageNight.risoGreen) } });
      for (const [sel, theme] of [[":root", "day"], [".dark", "night"]] as const) {
        addBase({ [sel]: { "--accent": channels(accent[theme]), "--accent-on": channels(onAccent[theme]), "--glow": channels(rooms.people), "--glow-a": String(glowAlpha[theme]) } });
      }
      for (const name of Object.keys(rooms) as Room[]) addBase({ [`[data-room="${name}"]`]: { "--glow": channels(rooms[name]) } });
    }),
  ],
} satisfies Config;
