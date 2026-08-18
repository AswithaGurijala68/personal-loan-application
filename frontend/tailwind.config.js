/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: '#F3F5F7',
        paperDim: '#E9ECF0',
        ink: '#101B33',
        navy: '#1B2A4A',
        navyDeep: '#0D1730',
        gold: '#C89B3C',
        goldSoft: '#E4C77A',
        teal: '#2F6F62',
        coral: '#C1483D',
        line: '#D7DCE3',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
