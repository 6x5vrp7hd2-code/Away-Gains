/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        carbon: '#080808',
        plate: '#131313',
        raised: '#1E1D1C',
        rail: '#34322F',
        dim: '#ABA7A1',
        steel: '#CFCBC4',
        amber: '#EFA21C'
      },
      fontFamily: {
        display: ['Montserrat', '"Arial Black"', 'sans-serif'],
        body: ['"Source Sans 3"', 'system-ui', 'sans-serif'],
        sans: ['"Source Sans 3"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
