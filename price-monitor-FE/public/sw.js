// Keeps the app usable with no signal at the till: the last answers are kept on the phone.
// The build fills in the list of files, so every page opens offline and old versions are dropped.
const FILES = [/*files*/]
const SHELL = 'pm-shell-/*version*/', DATA = 'pm-data-v1'
const KEEP = /^\/api\/(cards|offers|reminders|savings|shops|auth\/me)/

self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(['/', '/theme.js', '/favicon.svg', '/icon-192.png', ...FILES])).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![SHELL, DATA].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())))

const fresh = async (req, name, key = req) => {
  const cache = await caches.open(name)
  try {
    const res = await fetch(req)
    if (res.ok) await cache.put(key, res.clone())
    return res
  } catch (err) {
    const old = await cache.match(key)
    if (!old) throw err
    const headers = new Headers(old.headers); headers.set('x-from-cache', '1')
    return new Response(old.body, { status: old.status, headers })
  }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (e.request.mode === 'navigate') e.respondWith(fresh(e.request, SHELL, '/'))
  else if (u.pathname.startsWith('/assets/')) e.respondWith(caches.match(e.request).then(hit => hit || fresh(e.request, SHELL)))
  else if (KEEP.test(u.pathname)) e.respondWith(fresh(e.request, DATA, u.pathname + u.search))
})
// Signing out removes everything personal from this device.
self.addEventListener('message', e => { if (e.data === 'forget') e.waitUntil(caches.delete(DATA)) })

self.addEventListener('push', e => {
  let m = {}
  try { m = e.data.json() } catch { /* show the default text */ }
  e.waitUntil(self.registration.showNotification(m.title || 'Price Monitor', { body: m.body || '', icon: '/icon-192.png', badge: '/icon-192.png', data: { url: m.url || '/dashboard' } }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = new URL(e.notification.data.url, location.origin)
  if (url.origin !== location.origin) return
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async list => {
    for (const c of list) if ('focus' in c) { await c.focus(); return c.navigate(url.href) }
    return self.clients.openWindow(url.href)
  }))
})
