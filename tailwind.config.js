/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#16834B", dark: "#10633A", tint: "#E7F5EC" },
        marker: "#F4D35E",
        page: "#F5F8F6",
        text: "#17251D",
        muted: "#64746A",
        line: "#DCE8DF",
        ok: "#16834B",
        bad: "#C2362F",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Source Sans 3"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 8px 28px rgba(20, 75, 43, 0.07)",
      },
    },
  },
  plugins: [],
};
