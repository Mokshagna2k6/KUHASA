/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Manrope"', "Inter", "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        ivory: "#F6F4EF",
        ink: "#202C39",
        muted: "#697581",
        terracotta: "#C65D3A",
        divider: "#E7E3DA",
        safe: "#26765A",
        watch: "#D59A35",
        alert: "#B84038",
      },
    },
  },
  plugins: [],
};
