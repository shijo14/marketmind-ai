/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: "#060911",
        cardBg: "rgba(13, 20, 38, 0.6)",
        accentBlue: "#3b82f6",
        accentIndigo: "#6366f1",
        accentTeal: "#0d9488",
        successGreen: "#10b981",
        dangerRed: "#ef4444"
      },
      boxShadow: {
        glow: "0 0 20px rgba(99, 102, 241, 0.15)"
      }
    },
  },
  plugins: [],
}
