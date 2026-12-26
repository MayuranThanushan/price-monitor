export type Theme = 'system' | 'light' | 'dark'
export const getTheme = () => (localStorage.getItem('pm_theme') as Theme) || 'system'
const media = matchMedia('(prefers-color-scheme: dark)')
const apply = () => { const t = getTheme(); document.documentElement.dataset.theme = t === 'dark' || (t === 'system' && media.matches) ? 'dark' : 'light' }
media.addEventListener('change', apply)
export function setTheme(t: Theme) { localStorage.setItem('pm_theme', t); apply() }
