import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import AppErrorBoundary from './components/ui/AppErrorBoundary'
import { ToastProvider } from './context/ToastStore'
import { useAuthStore } from './context/AuthStore'
import { startServiceWorker } from './utils/device'
import './utils/theme'
import './index.css'

const queryClient = new QueryClient({ defaultOptions: { mutations: { networkMode: 'always' }, queries: { networkMode: 'always', staleTime: 20000, refetchOnWindowFocus: false, retry: (n, e: any) => n < 2 && !(e?.response?.status < 500) } } })

// The next person to sign in on this browser must not see the last person's lists.
useAuthStore.subscribe((s, before) => { if (before.token && !s.token) queryClient.clear() })
// After an update, a page opened earlier may ask for a file that is gone. Reload once to get the new one.
window.addEventListener('vite:preloadError', () => { if (Date.now() - Number(sessionStorage.getItem('pm_reload') || 0) > 10000) { sessionStorage.setItem('pm_reload', String(Date.now())); location.reload() } })
startServiceWorker()

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AppErrorBoundary>
            <App />
          </AppErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  </React.StrictMode>
)
