/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        mono: {
          bg: '#0A0C10',
          surface: 'rgba(22, 27, 34, 0.65)',
          border: 'rgba(255, 255, 255, 0.12)',
          hoverBorder: 'rgba(255, 255, 255, 0.4)',
          text: '#F0F6FC',
          subtext: '#8B949E',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
      }
    }
  },
  plugins: [],
}
