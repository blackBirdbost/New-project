/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#2A35C9", dark: "#1B2390", tint: "#E6E8FA" },
        marker: "#FFD84D",
        page: "#F3F5F9",
        text: "#1B1F2A",
        muted: "#5B6275",
        line: "#DDE1EA",
        ok: "#1F8A5B",
        bad: "#C2362F",
        forest: {
          DEFAULT: "#0F6B5C",
          deep: "#0D3B30",
          ink: "#0D2F27",
          muted: "#4A6259",
        },
        mint: {
          DEFAULT: "#CDE9DF",
          dark: "#B9DCCF",
          bg: "#EEF5F1",
        },
        sun: {
          DEFAULT: "#FFD84D",
          soft: "#FFEDA3",
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Source Sans 3"', "ui-sans-serif", "system-ui", "sans-serif"],
        lexend: ["Lexend", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
