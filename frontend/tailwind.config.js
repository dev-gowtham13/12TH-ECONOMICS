/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Core Visual Identity Palette
        glacier: {
          DEFAULT: '#62A7EA',
          dark: '#3B82CE',
          light: '#93C5FD',
          soft: '#EFF6FF',
          border: '#BFDBFE',
        },
        navy: {
          DEFAULT: '#0C1B48',
          light: '#162A66',
          dark: '#081233',
          hover: '#172C6B',
          border: '#1E3578',
          muted: '#94A3B8',
        },
        lemon: {
          DEFAULT: '#F7EA1E',
          dark: '#D4C308',
          soft: '#FEFCE8',
          border: '#FEF08A',
        },
        canvas: '#EFF6FF',
        surface: '#FFFFFF',
        heading: '#0C1B48',
        subtle: '#475569',
        line: '#DBEAFE',

        // Semantic tokens mapped to the new palette (no purple!)
        sidebar: {
          DEFAULT: '#0C1B48',
          hover: '#162A66',
          border: '#1E3578',
          muted: '#93C5FD',
        },
        brand: {
          DEFAULT: '#62A7EA',
          dark: '#2563EB',
          soft: '#EFF6FF',
          border: '#BFDBFE',
        },
        accent: {
          DEFAULT: '#0C1B48',
          dark: '#081233',
          soft: '#EFF6FF',
        },
        success: {
          DEFAULT: '#10B981',
          dark: '#059669',
          soft: '#ECFDF5',
          border: '#A7F3D0',
        },
        warning: {
          DEFAULT: '#F59E0B',
          dark: '#B45309',
          soft: '#FFFBEB',
          border: '#FDE68A',
        },
        danger: {
          DEFAULT: '#EF4444',
          dark: '#DC2626',
          soft: '#FEF2F2',
          border: '#FECACA',
        },

        // Legacy compatibility aliases
        paper: '#EFF6FF',
        border: '#DBEAFE',
        ink: '#0C1B48',
        muted: '#475569',
        teal: {
          DEFAULT: '#62A7EA',
          dark: '#2563EB',
          soft: '#EFF6FF',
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
          DEFAULT: '#854D0E',
          soft: '#FEFCE8',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans Tamil"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Noto Serif Tamil"', '"Noto Sans Tamil"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(12, 27, 72, 0.05), 0 6px 20px rgba(12, 27, 72, 0.04)',
        'card-hover': '0 6px 16px rgba(12, 27, 72, 0.08), 0 14px 32px rgba(98, 167, 234, 0.16)',
        brand: '0 6px 20px rgba(98, 167, 234, 0.35)',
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
