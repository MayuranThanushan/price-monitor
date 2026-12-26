import React from 'react'

interface Props { title: string; description?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode; className?: string }

export default function SectionClean({ title, description, actions, children, className = '' }: Props) {
  return (
    <section className={className}>
      <div className='mb-3 flex items-end justify-between gap-4'>
        <div>
          <h2 className='text-lg font-semibold tracking-tight text-brandBlack'>{title}</h2>
          {description && <p className='mt-0.5 text-sm text-gray-600'>{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
