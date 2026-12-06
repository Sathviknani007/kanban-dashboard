/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        nebula: {
          bg: '#0b0f14',
          secondary: '#0f1720',
          aqua: '#2dd4bf',
          aquaLight: '#7fe6dd',
          magenta: '#e879f9',
          magentaSoft: '#f0a6ff',
        },
      },
    },
  },
  plugins: [],
};
