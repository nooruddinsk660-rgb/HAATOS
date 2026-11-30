/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { forest: '#24483B', deep: '#19382F', ivory: '#F5F0E6', terracotta: { DEFAULT: '#B96745', ink: '#9A5236' }, mustard: '#D2AD65', charcoal: '#292D2A', muted: '#5C6058', grey: '#777A72', line: '#E6E0D4', success: '#44785B', warning: { DEFAULT: '#BD8C38', ink: '#7A5A1C' }, danger: { DEFAULT: '#B74E45', ink: '#A0433B' } },
      fontFamily: { serif: ['Lora', 'Georgia', 'serif'], sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(41,45,42,.04)' },
      borderRadius: { xl: '12px' },
    },
  },
  plugins: [],
};
