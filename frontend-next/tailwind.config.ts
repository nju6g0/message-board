import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Background Colors
        'page-bg': '#F5F4F1',
        'card-surface': '#FFFFFF',
        'elevated-surface': '#FAFAF8',
        
        // Text Colors
        'text-primary': '#1A1918',
        'text-secondary': '#6D6C6A',
        'text-tertiary': '#9C9B99',
        
        // Border Colors
        'border-subtle': '#E5E4E1',
        'border-strong': '#D1D0CD',
        
        // Accent Colors
        'primary-green': '#3D8A5A',
        'light-green': '#C8F0D8',
        'dark-green': '#4D9B6A',
        
        // Functional Colors
        'warning': '#D4A64A',
        'error': '#D08068',
      },
      fontFamily: {
        'outfit': ['Outfit', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'display': ['32px', { lineHeight: '1.2', fontWeight: '700', letterSpacing: '-1px' }],
        'h1': ['26px', { lineHeight: '1.3', fontWeight: '600', letterSpacing: '-0.5px' }],
        'h2': ['22px', { lineHeight: '1.3', fontWeight: '600', letterSpacing: '-0.3px' }],
        'h3': ['18px', { lineHeight: '1.3', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '1.5', fontWeight: '600' }],
        'body': ['15px', { lineHeight: '1.5', fontWeight: '500' }],
        'body-sm': ['14px', { lineHeight: '1.5', fontWeight: '400' }],
        'caption': ['13px', { lineHeight: '1.4', fontWeight: '400' }],
        'footnote': ['12px', { lineHeight: '1.4', fontWeight: '400' }],
      },
      spacing: {
        '2xs': '4px',
        'xs': '8px',
        'sm': '12px',
        'md': '16px',
        'lg': '20px',
        'xl': '24px',
        '2xl': '32px',
        '3xl': '40px',
      },
      borderRadius: {
        'sm': '8px',
        'DEFAULT': '12px',
        'md': '16px',
        'lg': '20px',
      },
      boxShadow: {
        'subtle': '0 2px 12px rgba(26, 25, 24, 0.03)',
        'DEFAULT': '0 2px 12px rgba(26, 25, 24, 0.05)',
        'elevated': '0 4px 20px rgba(26, 25, 24, 0.06)',
      },
    },
  },
  plugins: [],
}

export default config
