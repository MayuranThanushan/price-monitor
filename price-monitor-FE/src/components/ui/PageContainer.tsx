import React, { useEffect } from 'react'

interface Props { title: string; description?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode }

export default function PageContainer({ title, description, actions, children }: Props) {
  useEffect(() => { document.title = `${title} | Price Monitor` }, [title])
  return (
    <div className='mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8'>
      <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
        <div className='min-w-0'>
          <h1 className='text-2xl font-bold tracking-tight text-brandBlack'>{title}</h1>
          {description && <p className='mt-1 max-w-prose text-sm text-gray-600'>{description}</p>}
        </div>
        {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
      </div>
      {children}
    </div>
  )
}
