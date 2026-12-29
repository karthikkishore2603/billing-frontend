/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          navy:   '#111844',
          medium: '#4B5694',
          muted:  '#7288AE',
          cream:  '#EAE0CF',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          secondary: '#F7F8FA',
          dark: '#0F1320',
          'dark-card': '#161B2E',
        },
        border: {
          DEFAULT: '#E8EAED',
          dark: '#1E2640',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        'display': ['32px', { lineHeight: '40px', fontWeight: '700' }],
        'heading-1': ['20px', { lineHeight: '28px', fontWeight: '600' }],
        'heading-2': ['16px', { lineHeight: '24px', fontWeight: '600' }],
        'heading-3': ['14px', { lineHeight: '20px', fontWeight: '600' }],
        'body': ['13px', { lineHeight: '20px', fontWeight: '400' }],
        'body-sm': ['12px', { lineHeight: '18px', fontWeight: '400' }],
        'label': ['11px', { lineHeight: '16px', fontWeight: '500' }],
        'label-sm': ['10px', { lineHeight: '14px', fontWeight: '400' }],
        'amount': ['24px', { lineHeight: '32px', fontWeight: '700' }],
        'amount-sm': ['13px', { lineHeight: '20px', fontWeight: '600' }],
      },
      spacing: {
        '4.5': '18px',
      },
      borderRadius: {
        'card': '10px',
        'input': '6px',
        'badge': '4px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.06)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.08)',
        'dropdown': '0 8px 24px rgba(0,0,0,0.12)',
        'modal': '0 20px 48px rgba(0,0,0,0.16)',
      }
    },
  },
  plugins: [],
}
