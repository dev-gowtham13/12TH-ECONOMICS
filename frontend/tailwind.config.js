/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FAFC',
        sidebar: {
          DEFAULT: '#111827',
          hover: '#1F2937',
          border: '#1F2937',
          muted: '#94A3B8',
        },
        brand: {
          DEFAULT: '#6366F1',
          dark: '#4F46E5',
          soft: '#EEF2FF',
          border: '#C7D2FE',
        },
        accent: {
          DEFAULT: '#8B5CF6',
          dark: '#7C3AED',
          soft: '#F5F3FF',
        },
        heading: '#111827',
        subtle: '#64748B',
        line: '#E2E8F0',
        surface: '#FFFFFF',
        success: {
          DEFAULT: '#10B981',
          dark: '#059669',
          soft: '#ECFDF5',
          border: '#A7F3D0',
        },
        warning: {
          DEFAULT: '#F59E0B',
          dark: '#D97706',
          soft: '#FFFBEB',
          border: '#FDE68A',
        },
        danger: {
          DEFAULT: '#EF4444',
          dark: '#DC2626',
          soft: '#FEF2F2',
          border: '#FECACA',
        },
        // Backwards-compatible semantic aliases so existing components keep working seamlessly
        paper: '#F8FAFC',
        border: '#E2E8F0',
        ink: '#111827',
        muted: '#64748B',
        teal: {
          DEFAULT: '#6366F1',
          dark: '#4F46E5',
          soft: '#EEF2FF',
        },
        ok: {
          DEFAULT: '#10B981',
          soft: '#ECFDF5',
        },
        warn: {
          DEFAULT: '#EF4444',
          soft: '#FEF2F2',
        },
        imp: {
          DEFAULT: '#D97706',
          soft: '#FFFBEB',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans Tamil"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Noto Serif Tamil"', '"Noto Sans Tamil"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 4px 12px rgba(15, 23, 42, 0.06), 0 12px 28px rgba(99, 102, 241, 0.09)',
        brand: '0 6px 20px rgba(99, 102, 241, 0.25)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 240ms cubic-bezier(0.22, 1, 0.36, 1)',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
