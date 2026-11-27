import type { Config } from 'tailwindcss';
// Colors come from CSS variables set in app/layout.tsx from the DB (settings table)
export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: { colors: { primary: 'var(--p)', secondary: 'var(--s)' } } },
  plugins: [],
} satisfies Config;
