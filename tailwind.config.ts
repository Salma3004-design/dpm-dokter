import type { Config } from "tailwindcss";

// Sage (acuan EMCO 46 = #B6D6A7 pada tingkat 300) sebagai warna dominan, skala 50–900. Peach hanya untuk tombol ajakan.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sage: {
          50: "#F4F9F1", 100: "#E7F1E1", 200: "#D1E5C6", 300: "#B6D6A7", 400: "#96BE84",
          500: "#77A464", 600: "#5D8849", 700: "#496C3A", 800: "#38532D", 900: "#263920",
          DEFAULT: "#B6D6A7", dark: "#5D8849", light: "#E7F1E1",
        },
        beige: "#EFE6D6",
        peach: { DEFAULT: "#F2C4A8", dark: "#E3A988" },
        ink: "#26332A",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
