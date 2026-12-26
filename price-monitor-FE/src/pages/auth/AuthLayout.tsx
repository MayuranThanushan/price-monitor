import React, { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { visitor } from '../../api'
import { CardVisual } from '../../components/ui/Bits'
import Logo from '../../components/ui/Logo'

export default function AuthLayout({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  const { data } = useQuery(['public'], visitor.summary, { staleTime: 300000, retry: false })
  useEffect(() => { document.title = `${title} | Price Monitor` }, [title])
  return (
    <div className='grid min-h-dvh lg:grid-cols-[1fr_1.1fr]'>
      <main className='flex flex-col px-5 pb-10 pt-6 sm:px-10'>
        <Link to='/' aria-label='Price Monitor front page' className='self-start'><Logo night={false} /></Link>
        <div className='m-auto w-full max-w-[400px] py-10'>
          <h1 className='display text-[36px] sm:text-[46px]'>{title}</h1>
          <p className='mb-8 mt-3 text-base text-muted'>{intro}</p>
          {children}
        </div>
      </main>
      <div aria-hidden className='relative hidden overflow-hidden bg-night lg:block'>
        <div className='absolute left-1/2 top-1/2 h-[620px] w-[460px] -translate-x-1/2 -translate-y-1/2 -rotate-6'>{data?.banks.filter(b => b.offers).map((b, i) => <span key={b.id} className='animate-rise absolute left-0 w-full' style={{ top: i * 52, animationDelay: `${i * 50}ms`, animationFillMode: 'backwards' }}><CardVisual bank={b} card={{ type: b.types[0], network: b.networks[0], tier: '', nickname: '' }} className='shadow-[0_-14px_40px_-8px_rgba(0,0,0,.8)]' /></span>)}</div>
      </div>
    </div>
  )
}
