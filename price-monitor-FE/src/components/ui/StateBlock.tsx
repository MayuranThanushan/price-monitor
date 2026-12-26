import React from 'react'
import { AlertTriangle, RotateCw } from 'lucide-react'
import Button from './Button'
import { errorText } from '../../api/axiosClient'

export function Skeleton({ rows = 3, className = 'h-24' }: { rows?: number; className?: string }) {
  return <div role='status' aria-label='Loading' className='space-y-3'>{Array.from({ length: rows }, (_, i) => <div key={i} className={`animate-pulse rounded-lg bg-gray-200/70 ${className}`} />)}</div>
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role='alert' className='flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800'>
      <AlertTriangle className='h-5 w-5 shrink-0' aria-hidden />
      <span className='flex-1'>{errorText(error)}</span>
      {retry && <Button variant='outline' size='sm' leftIcon={<RotateCw className='h-3.5 w-3.5' />} onClick={retry}>Try again</Button>}
    </div>
  )
}

export function EmptyState({ icon, title, children, action }: { icon?: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className='panel flex flex-col items-center px-6 py-12 text-center'>
      {icon && <div className='mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-brandGreen/10 text-brandGreen-text'>{icon}</div>}
      <p className='font-semibold text-brandBlack'>{title}</p>
      {children && <p className='mt-1 max-w-md text-sm text-gray-600'>{children}</p>}
      {action && <div className='mt-5'>{action}</div>}
    </div>
  )
}
