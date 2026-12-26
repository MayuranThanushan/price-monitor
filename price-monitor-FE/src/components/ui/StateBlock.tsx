import React from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'
import Button from './Button'
import { errorText } from '../../api/axiosClient'

export function Skeleton({ rows = 3, className = 'h-24' }: { rows?: number; className?: string }) {
  return <div role='status' aria-label='Loading' className='space-y-3'>{Array.from({ length: rows }, (_, i) => <div key={i} className={`animate-pulse rounded-panel bg-sunk ${className}`} />)}</div>
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role='alert' className='flex flex-wrap items-center gap-3 rounded-panel bg-badsoft p-4 text-sm font-medium text-bad'>
      <AlertTriangle className='h-5 w-5 shrink-0' aria-hidden />
      <span className='flex-1'>{errorText(error)}</span>
      {retry && <Button variant='outline' size='sm' leftIcon={<RotateCw className='h-3.5 w-3.5' />} onClick={retry}>Try again</Button>}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className='rounded-panel border-2 border-dashed border-line px-6 py-10 sm:px-10 sm:py-14'>
      <p className='text-xl font-extrabold tracking-tight'>{title}</p>
      {children && <p className='mt-2 max-w-[52ch] text-[15px] text-muted'>{children}</p>}
      {action && <div className='mt-6'>{action}</div>}
    </div>
  )
}
