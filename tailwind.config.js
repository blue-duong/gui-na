/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#FFF8F3",
        blush: "#F5DDE0",
        rose: "#D992A1",
        coral: "#EBA7AA",
        burgundy: "#813F4C",
      },
      fontFamily: {
        display: ["'Playfair Display'", "ui-serif", "Georgia", "serif"],
        sans: ["'DM Sans'", "ui-sans-serif", "system-ui", "sans-serif"],
        hand: ["'Caveat'", "'Patrick Hand'", "cursive"],
      },
      boxShadow: {
        soft: "0 30px 60px -30px rgba(129,63,76,0.45)",
        card: "0 16px 34px -20px rgba(129,63,76,0.55)",
      },
    },
  },
  plugins: [],
};
