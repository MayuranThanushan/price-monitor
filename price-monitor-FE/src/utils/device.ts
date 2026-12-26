import { notifications } from '../api'

// ---- Offline app ----
export function startServiceWorker() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* the site still works without it */ }) })
}

// ---- Install button ----
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let waiting: InstallEvent | null = null
const listeners = new Set<() => void>()
const tell = () => listeners.forEach(f => f())
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); waiting = e as InstallEvent; tell() })
window.addEventListener('appinstalled', () => { waiting = null; tell() })
export const installed = () => matchMedia('(display-mode: standalone)').matches || !!(navigator as { standalone?: boolean }).standalone
export const canInstall = () => !!waiting
export const onInstallChange = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
export async function install() { await waiting?.prompt(); waiting = null; tell() }
export const isIos = /iphone|ipad/i.test(navigator.userAgent)

// ---- Phone notifications ----
export const pushSupported = () => import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const bytes = (s: string) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
export async function currentDevice() { return pushSupported() ? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) || null : null }
export async function enablePush() {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked for this site. Allow them in your browser settings, then try again.')
  const reg = await navigator.serviceWorker.ready, key = await notifications.pushKey()
  const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) })
  return notifications.addDevice(sub.toJSON())
}
export async function disablePush() {
  const sub = await currentDevice()
  if (sub) { await notifications.removeDevice(sub.endpoint); await sub.unsubscribe() }
}
// On sign-out: this device must not receive or show the previous person's data.
export async function forgetDevice() {
  try { await disablePush() } catch { /* offline: the server drops the device when it next fails */ }
  navigator.serviceWorker?.controller?.postMessage('forget')
}
