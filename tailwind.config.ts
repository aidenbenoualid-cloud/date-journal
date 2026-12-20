import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-body)', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#BF5A43',
          dark: '#9E3D2A',
          light: '#E8927A',
        },
        cream: '#FDF7F2',
        line: '#F1E3D9',
        rose: {
          50: '#FFF5F0',
          100: '#FFE8DC',
          200: '#F5D0C0',
          300: '#E8A88E',
        },
        brown: {
          dark: '#2D1B12',
          mid: '#7D5347',
          light: '#9C7566',
        },
        amber: {
          400: '#D4A853',
          500: '#C49030',
          600: '#8F5E17',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(45, 27, 18, 0.04), 0 8px 24px -12px rgba(45, 27, 18, 0.12)',
        float: '0 2px 6px rgba(45, 27, 18, 0.06), 0 16px 40px -12px rgba(45, 27, 18, 0.28)',
      },
    },
  },
  plugins: [],
};

export default config;
