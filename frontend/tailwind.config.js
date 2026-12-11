/** @type {import('tailwindcss').Config} */

// "Barter Ledger" palette. These scales intentionally OVERRIDE Tailwind's
// default indigo/emerald/amber/rose/slate/... so the SaaS layout's hardcoded
// palette classes render in the original ledger look without touching JSX.
const terracotta = {
  50: '#fdf3ef', 100: '#fae3d9', 200: '#f4c3b0', 300: '#ec9c7f', 400: '#f0744f',
  500: '#e2603a', 600: '#d94e28', 700: '#bf3e1b', 800: '#9a3217', 900: '#7a2915', 950: '#42130a',
};
const forest = {
  50: '#eef7f2', 100: '#d5ede0', 200: '#aedcc4', 300: '#7fc6a3', 400: '#52b788',
  500: '#2f8f66', 600: '#237553', 700: '#1e5e45', 800: '#194b38', 900: '#143d2e', 950: '#0a2219',
};
const ochre = {
  50: '#fdf6e9', 100: '#f9e8c6', 200: '#f2d08e', 300: '#ebbb60', 400: '#e6aa3e',
  500: '#c98a22', 600: '#a86d14', 700: '#8a5811', 800: '#6e4610', 900: '#5a3a10', 950: '#321f06',
};
const brick = {
  50: '#fef3f2', 100: '#fee4e2', 200: '#fecdca', 300: '#fda29b', 400: '#f97066',
  500: '#e5483d', 600: '#c9342a', 700: '#b42318', 800: '#912018', 900: '#7a1b14', 950: '#440c08',
};
const stone = {
  50: '#faf7f1', 100: '#f1ebe0', 200: '#e3dccd', 300: '#cbc2b2', 400: '#a59d90',
  500: '#766f64', 600: '#5d574e', 700: '#4e4941', 800: '#2e2b27', 900: '#1f1d1a', 950: '#161513',
};
const plum = {
  50: '#f8f1f5', 100: '#efe0ea', 200: '#dfc2d5', 300: '#c79bb8', 400: '#ad7699',
  500: '#93597f', 600: '#7a4a6a', 700: '#643d57', 800: '#4f3045', 900: '#3d2536', 950: '#22141e',
};
const inkBlue = {
  50: '#f0f4f7', 100: '#dbe4ec', 200: '#b9cbd9', 300: '#8fabc0', 400: '#6a8ca6',
  500: '#4e728d', 600: '#3d5a73', 700: '#33495d', 800: '#2a3c4c', 900: '#22303d', 950: '#141c24',
};

export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: 'rgb(var(--bg-canvas-rgb) / <alpha-value>)',
        surface: 'rgb(var(--bg-card-rgb) / <alpha-value>)',
        subtle: 'rgb(var(--bg-subtle-rgb) / <alpha-value>)',
        line: 'var(--border-subtle)',
        'line-strong': 'rgb(var(--border-strong-rgb) / <alpha-value>)',
        ink: {
          DEFAULT: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        brand: terracotta,
        indigo: terracotta,
        violet: plum,
        purple: plum,
        orange: terracotta,
        emerald: forest,
        green: forest,
        amber: ochre,
        yellow: ochre,
        rose: brick,
        red: brick,
        slate: stone,
        gray: stone,
        blue: inkBlue,
        sky: inkBlue,
      },
      borderRadius: {
        md: '4px',
        lg: '6px',
        xl: '8px',
        '2xl': '12px',
      },
      boxShadow: {
        sm: '2px 2px 0 0 var(--shadow-color)',
        card: '3px 3px 0 0 var(--shadow-color)',
        'card-hover': '5px 5px 0 0 var(--shadow-color)',
        lg: '5px 5px 0 0 var(--shadow-color)',
        modal: '8px 8px 0 0 var(--shadow-color)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
