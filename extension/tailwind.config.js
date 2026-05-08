/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{ts,tsx,html}", "./popup.html"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          50:  "#f0fdf4",
          500: "#22c55e",
          600: "#16a34a",
        },
        danger: {
          50:  "#fff1f2",
          500: "#ef4444",
          600: "#dc2626",
        },
        warn: {
          50:  "#fefce8",
          500: "#eab308",
          600: "#ca8a04",
        },
        surface: {
          900: "#0f0f13",
          800: "#18181f",
          700: "#22222c",
          600: "#2c2c38",
        },
      },
      keyframes: {
        pulse_ring: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%":       { opacity: "0.4", transform: "scale(1.15)" },
        },
      },
      animation: {
        pulse_ring: "pulse_ring 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
