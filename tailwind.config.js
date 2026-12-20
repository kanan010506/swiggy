/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        swiggy: {
          DEFAULT: '#FF5200',
          50: '#FFF3ED',
          100: '#FFE4D6',
          200: '#FFC5AB',
          500: '#FF5200',
          600: '#E64A00',
          700: '#CC4100',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
