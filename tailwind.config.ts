import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F9F6F0",
        paperRaised: "#FFFFFF",
        paperSunk: "#F0E9DD",
        ink: "#1A1410",
        inkSoft: "#4A4038",
        slate: "#6B6058",
        copper: "#E07A1F",
        copperStrong: "#C2630F",
        copperSoft: "#FBE3C4",
        pine: "#0F7A4C",
        pineSoft: "#DCF0E4",
        good: "#1E8A54",
        warn: "#B4791A",
        crit: "#C23B2E",
        deep: "#171009",
        deepRaised: "#211609",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      // Softer, less blocky corners than Tailwind's stock scale — used by
      // every `rounded`/`rounded-lg`/`rounded-xl` in the app, so bumping
      // these here lifts the whole product's feel with zero per-page edits.
      borderRadius: {
        DEFAULT: "0.5rem",
        md: "0.625rem",
        lg: "0.875rem",
        xl: "1.25rem",
        "2xl": "1.5rem",
      },
      // Warm, brown-toned shadows (instead of Tailwind's default cool gray)
      // that adapt to light/dark via CSS custom properties defined in
      // globals.css — keeps every `shadow-*` utility on-palette.
      boxShadow: {
        sm: "var(--shadow-sm)",
        DEFAULT: "var(--shadow-md)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-xl)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
        "gradient-pan": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "ring-in": {
          from: { strokeDashoffset: "var(--ring-circumference)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-delayed": "float 6s ease-in-out 1.5s infinite",
        "float-slow": "float 8s ease-in-out 0.75s infinite",
        "fade-in-up": "fade-in-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) both",
        "fade-in": "fade-in 0.5s ease both",
        shimmer: "shimmer 2.2s linear infinite",
        "gradient-pan": "gradient-pan 8s ease infinite",
      },
    },
  },
  plugins: [],
};
export default config;
