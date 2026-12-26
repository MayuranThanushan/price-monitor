import React from 'react'

interface Props { title: string; description?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode; className?: string }

export default function SectionClean({ title, description, actions, children, className = '' }: Props) {
  return (
    <section className={className}>
      <div className='mb-4 flex items-end justify-between gap-4'>
        <div>
          <h2 className='text-xl font-extrabold tracking-tight sm:text-2xl'>{title}</h2>
          {description && <p className='mt-1 text-sm text-muted'>{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
