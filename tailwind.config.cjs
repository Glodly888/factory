/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2A65CC',
        'primary-dark': '#1e4b99',
        secondary: '#F8F9FA',
        success: '#00B42A',
        warning: '#FF9F40',
        danger: '#F53F3F',
      },
      fontFamily: {
        sans: ['SF Pro', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

