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
    },
  },
  plugins: [],
};
export default config;
