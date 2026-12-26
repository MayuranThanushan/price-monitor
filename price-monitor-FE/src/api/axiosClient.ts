import axios from 'axios'
import { create } from 'zustand'
import { useAuthStore } from '../context/AuthStore'

// True while answers come from the copy kept on this device.
export const useNet = create<{ offline: boolean }>(() => ({ offline: false }))
const setOffline = (offline: boolean) => { if (useNet.getState().offline !== offline) useNet.setState({ offline }) }

// Vite only fills in values written exactly as import.meta.env.NAME.
// With no address set, the API is expected on the same host as the website.
const configured: string = import.meta.env.VITE_API_BASE_URL || ''

function withApiSuffix(host: string) {
  const trimmed = host.replace(/\/+$/, '')
  return trimmed.endsWith('/api') ? trimmed : trimmed + '/api'
}

export const baseURL = withApiSuffix(localStorage.getItem('pm_api_host') || configured || window.location.origin)

const api = axios.create({ baseURL, timeout: 45000 })

api.interceptors.request.use(cfg => {
  const { token } = useAuthStore.getState()
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(r => { setOffline(!!r.headers['x-from-cache']); return r }, err => {
  if (!err.response && err.code !== 'ERR_CANCELED') setOffline(true)
  // An ended session goes back to sign-in instead of leaving broken pages behind.
  if (err.response?.status === 401 && useAuthStore.getState().token) useAuthStore.getState().clearAuth()
  return Promise.reject(err)
})

export function errorText(e: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const err = e as any
  if (err?.response?.data?.error) return err.response.data.error
  if (err?.isAxiosError && !err.response) return 'Cannot reach the server. Check your connection and try again.'
  return fallback
}

export default api
