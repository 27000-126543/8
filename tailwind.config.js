/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: '#E6EDF8',
          100: '#C0D0F0',
          200: '#9AB3E8',
          300: '#7496E0',
          400: '#4E79D8',
          500: '#285CD0',
          600: '#0A2463',
          700: '#081E52',
          800: '#061841',
          900: '#041230',
        },
        accent: {
          50: '#E3FCF7',
          100: '#99F5E0',
          200: '#4FEBC9',
          300: '#00E1B2',
          400: '#00B48E',
          500: '#00876A',
        },
        dark: {
          900: '#0A0F1C',
          800: '#111827',
          700: '#1F2937',
          600: '#374151',
          500: '#4B5563',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'blink': 'blink 1s ease-in-out infinite',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.3' },
        },
      },
    },
  },
  plugins: [],
};
