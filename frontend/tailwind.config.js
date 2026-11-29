/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        page: 'var(--bg-page)',
        sidebar: 'var(--bg-sidebar)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        hoverbg: 'var(--bg-hover)',
        line: {
          DEFAULT: 'var(--border-default)',
          strong: 'var(--border-strong)',
        },
        txt: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          inverse: 'var(--text-inverse)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
      },
      boxShadow: {
        xs: 'var(--shadow-xs)',
        sm: 'var(--shadow-sm)',
        modal: 'var(--shadow-modal)',
      },
      // Tailwind transition-* sınıfları da hareket token'larını kullanır
      transitionDuration: {
        DEFAULT: 'var(--dur-base)',
        150: 'var(--dur-fast)',
        200: 'var(--dur-base)',
        300: 'var(--dur-slow)',
      },
      transitionTimingFunction: {
        DEFAULT: 'var(--ease-out)',
      },
    },
  },
  plugins: [],
};
