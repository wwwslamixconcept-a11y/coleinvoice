/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef3ff',
          100: '#dfe8ff',
          200: '#c3d3fc',
          300: '#9db6f8',
          400: '#7394ee',
          500: '#3865e5',
          600: '#204ed8',
          700: '#193fb8',
          800: '#183693',
          900: '#172b73',
        },
      },
    },
  },
  plugins: [],
}
