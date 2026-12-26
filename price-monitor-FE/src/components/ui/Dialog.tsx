import React, { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import Button from './Button'

interface Props { title: string; onClose: () => void; children: React.ReactNode; side?: boolean }

// The native dialog element handles focus trapping, Escape and the page behind it.
export default function Dialog({ title, onClose, children, side }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!, overflow = document.body.style.overflow
    if (!d.open) d.showModal()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow; d.close() }
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} onMouseDown={e => { if (e.target === ref.current) onClose() }}
      className={`p-0 text-brandBlack shadow-xl backdrop:bg-black/50 ${side ? 'animate-slide-in m-0 ml-auto h-dvh max-h-none w-full max-w-md' : 'animate-fade-in max-h-[92dvh] w-[calc(100%-2rem)] max-w-lg rounded-lg'}`}>
      <div className={`flex flex-col ${side ? 'h-full' : 'max-h-[92dvh]'}`}>
        <div className='flex items-center justify-between gap-3 border-b border-gray-200 py-2 pl-5 pr-2'>
          <h2 className='truncate text-base font-semibold'>{title}</h2>
          <Button variant='icon' aria-label='Close' onClick={onClose}><X className='h-5 w-5' /></Button>
        </div>
        <div className='flex-1 overflow-y-auto overscroll-contain p-5'>{children}</div>
      </div>
    </dialog>
  )
}
