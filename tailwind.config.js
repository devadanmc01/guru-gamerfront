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
          subtext: '#9DA7B3',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 25px rgba(255, 255, 255, 0.08)',
        'glow-sm': '0 0 12px rgba(255, 255, 255, 0.06)',
        'glow-lg': '0 0 40px rgba(255, 255, 255, 0.12)',
        'card-hover': '0 12px 40px rgba(255, 255, 255, 0.08)',
        'top-match': '0 0 30px rgba(255, 255, 255, 0.06)',
        'modal': '0 20px 80px rgba(0, 0, 0, 0.6)',
      },
      keyframes: {
        'float-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-2px)' },
          '75%': { transform: 'translateX(2px)' },
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
        'float-up': 'float-up 0.4s ease-out both',
        'float-up-stagger': 'float-up 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        shake: 'shake 0.4s ease-in-out',
      }
    }
  },
  plugins: [],
}
