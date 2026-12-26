const c = name => `rgb(var(--${name}) / <alpha-value>)`
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Every colour is a role, so light and dark share the same classes. Values are in index.css.
      colors: {
        page: c('page'), surface: c('surface'), sunk: c('sunk'), ink: c('ink'), muted: c('muted'), line: c('line'),
        accent: c('accent'), fill: c('fill'), soft: c('soft'), warn: c('warn'), warnsoft: c('warnsoft'), bad: c('bad'), badsoft: c('badsoft'),
        night: '#0e0e0e', leaf: '#22c55e'
      },
      fontFamily: { sans: ['"Montserrat Variable"', 'system-ui', 'Helvetica', 'Arial', 'sans-serif'] },
      borderRadius: { panel: '18px', tile: '12px' },
      screens: { xs: '420px' }
    }
  },
  plugins: []
}
