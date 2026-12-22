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
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Source Sans 3"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
