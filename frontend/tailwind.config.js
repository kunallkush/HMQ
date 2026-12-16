/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        heading: ["Plus Jakarta Sans", "Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        brand: {
          emerald: "#2563EB",
          emeraldHover: "#1D4ED8",
          mint: "#3B82F6",
          softTint: "#EFF6FF",
          borderMint: "#BFDBFE",
          forest: "#1E3A8A",
          ink: "#0F172A",
          charcoal: "#111827",
        },
      },
    },
  },
  plugins: [],
};
