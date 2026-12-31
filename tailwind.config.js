/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#078A45", dark: "#056B35", tint: "#E8F7EE" },
        marker: "#F4D35E",
        page: "#FFFFFF",
        text: "#17251D",
        muted: "#64746A",
        line: "#DCE8DF",
        ok: "#078A45",
        bad: "#C2362F",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Source Sans 3"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 8px 28px rgba(7, 138, 69, 0.10)",
      },
    },
  },
  plugins: [],
};
