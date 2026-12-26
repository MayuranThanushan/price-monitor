import React, { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import Button from './Button'

interface Props { title: string; onClose: () => void; children: React.ReactNode; side?: boolean; tall?: boolean }

// The native dialog element handles focus trapping, Escape and the page behind it.
// On phones every dialog rises from the bottom, within reach of a thumb.
export default function Dialog({ title, onClose, children, side, tall }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!, overflow = document.body.style.overflow
    if (!d.open) d.showModal()
    const first = d.querySelector<HTMLElement>('[data-autofocus]') || d.querySelector('h2')
    first?.focus()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow; d.close() }
  }, [])
  const shape = side ? 'sm:mr-0 sm:mt-0 sm:h-dvh sm:max-h-none sm:max-w-[460px] sm:rounded-none sm:animate-slide-in' : 'sm:my-auto sm:max-h-[min(90dvh,680px)] sm:max-w-lg sm:rounded-panel'
  return (
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onMouseDown={e => { if (e.target === ref.current) onClose() }}
      className={`animate-rise mx-auto mb-0 mt-auto w-full max-w-none overflow-hidden rounded-t-[22px] bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 ${side || tall ? 'h-[92dvh]' : ''} max-h-[92dvh] ${shape}`}>
      <div className={`flex flex-col ${side ? 'h-full' : 'max-h-[92dvh] sm:max-h-[90dvh]'} ${tall ? 'h-full' : ''}`}>
        <div className='flex items-center justify-between gap-3 border-b border-line py-2 pl-5 pr-2'>
          <h2 tabIndex={-1} className='truncate outline-none text-lg font-extrabold tracking-tight'>{title}</h2>
          <Button variant='icon' aria-label='Close' onClick={onClose}><X className='h-5 w-5' /></Button>
        </div>
        <div className='flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]'>{children}</div>
      </div>
    </dialog>
  )
}
