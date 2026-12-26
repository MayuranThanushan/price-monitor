import { create } from 'zustand'

type UserInfo = { id?: string; name?: string; email?: string; role?: 'user' | 'admin' }
type AuthState = { token: string | null; user: UserInfo | null; setAuth: (token: string, user: UserInfo) => void; clearAuth: () => void }

function storedUser(): UserInfo | null {
  try { return JSON.parse(localStorage.getItem('pm_user') || 'null') } catch { return null }
}

export const useAuthStore = create<AuthState>(set => ({
  token: localStorage.getItem('pm_token'),
  user: storedUser(),
  setAuth: (token, user) => {
    localStorage.setItem('pm_token', token)
    localStorage.setItem('pm_user', JSON.stringify({ id: user.id, name: user.name, email: user.email, role: user.role }))
    set({ token, user })
  },
  clearAuth: () => {
    localStorage.removeItem('pm_token')
    localStorage.removeItem('pm_user')
    navigator.serviceWorker?.controller?.postMessage('forget')
    set({ token: null, user: null })
  }
}))
