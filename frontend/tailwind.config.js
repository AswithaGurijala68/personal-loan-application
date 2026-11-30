/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: '#F8FAFC',
        paperDim: '#F1F5F9',
        ink: '#0F172A',
        navy: '#1E293B',
        navyDeep: '#0F172A',
        brand: '#2563EB',
        brandDark: '#1D4ED8',
        brandLight: '#EFF6FF',
        line: '#E2E8F0',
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
