module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // `text` is the same green a step darker, so small text and white-on-green stay readable.
        brandGreen: { DEFAULT: '#16a34a', text: '#15803d', dark: '#166534' },
        brandBlack: '#0e0e0e'
      }
    }
  },
  plugins: []
}
