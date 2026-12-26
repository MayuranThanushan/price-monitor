// Runs before the page is drawn, so a dark screen never flashes white.
(function () {
  var t = localStorage.getItem('pm_theme') || 'system'
  document.documentElement.dataset.theme = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'
})()
