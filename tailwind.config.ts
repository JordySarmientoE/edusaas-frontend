import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'rgb(var(--color-primary) / <alpha-value>)',
          secondary: 'rgb(var(--color-secondary) / <alpha-value>)'
        },
        ink: '#112031',
        mist: '#f4f7fb'
      },
      boxShadow: {
        soft: '0 20px 60px rgba(17, 32, 49, 0.12)'
      },
      backgroundImage: {
        'hero-grid':
          'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.25) 1px, transparent 0)'
      }
    }
  },
  plugins: []
};

export default config;
