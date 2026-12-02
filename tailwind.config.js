/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF3FF',
          100: '#DCE7FF',
          200: '#BED1FF',
          300: '#95B4FF',
          400: '#648FFF',
          500: '#376EF2',
          600: '#174DE8',
          700: '#143FC0',
          800: '#12379A',
          900: '#102B72',
        },
      },
    },
  },
  plugins: [],
}
