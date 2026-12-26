import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { CheckCircle2, Info, XCircle } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info'
interface Toast { id: number; message: string; type: ToastType }
const ToastContext = createContext<{ showToast: (message: string, type?: ToastType) => void }>({ showToast: () => {} })
export const useToast = () => useContext(ToastContext)
const ICON = { success: CheckCircle2, error: XCircle, info: Info }
let next = 0

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = ++next
    setToasts(ts => [...ts.slice(-2), { id, message, type }])
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), type === 'error' ? 7000 : 4000)
  }, [])
  const box = useRef<HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }>(null)
  // Dialogs sit in the browser's top layer; re-showing the popover puts messages above them.
  useEffect(() => {
    const el = box.current
    if (!el?.showPopover) return
    try { el.hidePopover?.() } catch { /* already hidden */ }
    if (toasts.length) el.showPopover()
  }, [toasts])
  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div ref={box} aria-live='polite' {...{ popover: 'manual' }} className='pointer-events-none fixed inset-x-4 bottom-24 top-auto z-[60] m-0 w-auto flex-col items-center gap-2 border-0 bg-transparent p-0 open:flex sm:left-auto sm:items-end md:bottom-5 [&:popover-open]:flex'>
        {toasts.map(t => { const Icon = ICON[t.type]; return (
          <div key={t.id} className={`animate-fade-in flex max-w-sm items-center gap-2.5 rounded-tile px-4 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-white/15 ${t.type === 'error' ? 'bg-red-700' : 'bg-night'}`}>
            <Icon className={`h-4 w-4 shrink-0 ${t.type === 'success' ? 'text-green-400' : ''}`} aria-hidden />{t.message}
          </div>) })}
      </div>
    </ToastContext.Provider>
  )
}
