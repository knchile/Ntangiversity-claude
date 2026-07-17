import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#ECEBDD",
        paperRaised: "#F5F4EA",
        paperSunk: "#E2E0D0",
        ink: "#16211C",
        inkSoft: "#45524A",
        slate: "#5B665F",
        copper: "#A85A22",
        copperStrong: "#8B4718",
        copperSoft: "#F1E1CE",
        pine: "#2F5943",
        pineSoft: "#DEEAE1",
        good: "#2F7D53",
        warn: "#96631A",
        crit: "#A63B2E",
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
