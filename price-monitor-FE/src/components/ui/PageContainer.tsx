import React, { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { SECTIONS } from '../layout/sections'

interface Props { title: string; description?: React.ReactNode; actions?: React.ReactNode; children?: React.ReactNode; section?: keyof typeof SECTIONS }

export default function PageContainer({ title, description, actions, children, section }: Props) {
  useEffect(() => { document.title = `${title} | Price Monitor` }, [title])
  return (
    <div className='mx-auto w-full max-w-[1240px] px-4 pb-10 pt-6 sm:px-6 sm:pt-10'>
      <div className='mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 sm:mb-8'>
        <div className='min-w-0'>
          <h1 className='display text-[32px] sm:text-[44px]'>{title}</h1>
          {description && <p className='mt-2 max-w-[60ch] text-[15px] text-muted'>{description}</p>}
        </div>
        {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
      </div>
      {section && <nav aria-label={`${title} section`} className='mb-6 flex gap-6 border-b border-line'>
        {SECTIONS[section].map(([to, label]) => <NavLink key={to} to={to} end={to !== '/trackers'} className={({ isActive }) => `-mb-px flex min-h-[46px] items-center border-b-[3px] text-[15px] font-bold ${isActive ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{label}</NavLink>)}
      </nav>}
      {children}
    </div>
  )
}
