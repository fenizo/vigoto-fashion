import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Primary brand color
        primary: {
          DEFAULT: '#d67a73',
          50: '#fdf3f2',
          100: '#fbe5e3',
          200: '#f8cecc',
          300: '#f2aba7',
          400: '#e8807a',
          500: '#d67a73',
          600: '#c05049',
          700: '#a13f39',
          800: '#863735',
          900: '#703333',
        },
        brand: '#d67a73',
        // Material Design surface tokens (matching original HTML)
        'surface': '#f9f9f8',
        'surface-bright': '#f9f9f8',
        'surface-dim': '#d4dcda',
        'surface-variant': '#dde4e3',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f2f4f3',
        'surface-container': '#ebeeed',
        'surface-container-high': '#e4e9e8',
        'surface-container-highest': '#dde4e3',
        'surface-tint': '#d67a73',
        'on-surface': '#2d3433',
        'on-surface-variant': '#5a6060',
        'background': '#f9f9f8',
        'on-background': '#2d3433',
        'outline': '#757c7b',
        'outline-variant': '#adb3b2',
        'secondary': '#605f5c',
        'on-secondary': '#fbf8f4',
        'secondary-container': '#e5e2de',
        'secondary-fixed': '#e5e2de',
        'tertiary': '#5f5f5b',
        'on-tertiary': '#fbf9f3',
        'tertiary-container': '#f6f3ee',
        'on-primary': '#faf7f6',
        'on-primary-container': '#525151',
        'primary-container': '#e5e2e1',
        'primary-fixed': '#e5e2e1',
        'error': '#9f403d',
      },
      borderRadius: {
        DEFAULT: '1rem',
        'lg': '1.25rem',
        'xl': '1.5rem',
        'squircle': '2.5rem',
      },
      fontFamily: {
        serif: ['"Noto Serif"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        headline: ['"Noto Serif"', 'Georgia', 'serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
        label: ['Manrope', 'system-ui', 'sans-serif'],
      },
      animation: {
        shimmer: 'shimmer 1.5s infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
