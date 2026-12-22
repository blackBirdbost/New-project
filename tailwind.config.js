/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#D71920", dark: "#B5151B", tint: "#FDECEC" },
        ink: { DEFAULT: "#0A0A0A", dark: "#1F1F1F", tint: "#F3F4F6", soft: "#E5E7EB" },
        marker: "#FFD84D",
        page: "#F7F8FA",
        text: "#111111",
        muted: "#6B7280",
        line: "#E5E7EB",
        ok: "#15803D",
        bad: "#D71920",
      },
      fontFamily: {
        display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
