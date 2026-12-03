import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Champagne gold accent
        gold: {
          50: "#FBF8EF",
          100: "#F5EBD3",
          200: "#EAD7A8",
          300: "#DEC077",
          400: "#D2A94E",
          500: "#C1932B",
          600: "#A17622",
          700: "#855B1F",
          800: "#6E4A1E",
          900: "#5C3D1C",
          950: "#33210E",
        },
        // Rosewood / burgundy — replaces default rose for a luxe feel
        rose: {
          50: "#FAF1F0",
          100: "#F3DEDD",
          200: "#E4BAB7",
          300: "#D1908C",
          400: "#BC6060",
          500: "#9E3B46",
          600: "#7C2534",
          700: "#671C2B",
          800: "#531824",
          900: "#421620",
          950: "#260B12",
        },
      },
      fontFamily: {
        sans: ["var(--font-jost)", "system-ui", "sans-serif"],
        display: ["var(--font-cormorant)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
