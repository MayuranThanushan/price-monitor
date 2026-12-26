import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import AppErrorBoundary from './components/ui/AppErrorBoundary'
import { ToastProvider } from './context/ToastStore'
import './index.css'

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 20000, refetchOnWindowFocus: false, retry: (n, e: any) => n < 2 && !(e?.response?.status < 500) } } })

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
