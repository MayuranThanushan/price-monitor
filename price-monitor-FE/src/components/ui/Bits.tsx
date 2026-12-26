import React, { useState } from 'react'
import type { Bank, UserCard } from '../../types'
import { NETWORK, cap } from '../../utils/format'

type BankLike = Pick<Bank, 'name' | 'short' | 'color'>
type CardLike = Pick<UserCard, 'type' | 'network' | 'tier' | 'nickname'>

// A bank is always drawn as a small card in its own colour.
export function BankMark({ bank, name }: { bank?: BankLike; name?: string }) {
  return (
    <span className='inline-flex min-w-0 max-w-full items-center gap-1.5 text-xs font-semibold text-ink'>
      <span aria-hidden className='h-3 w-[18px] shrink-0 rounded-[3px] ring-1 ring-black/10' style={{ background: bank?.color || '#6b7280' }} />
      <span className='truncate'>{bank?.short || name}</span>
    </span>
  )
}

export function CardVisual({ card, bank, className = '' }: { card: CardLike; bank?: BankLike; className?: string }) {
  return (
    <div className={`relative flex aspect-[1.586] w-full flex-col justify-between overflow-hidden rounded-[16px] p-[7%] text-white ring-1 ring-inset ring-white/15 ${className}`} style={{ backgroundColor: bank?.color || '#374151' }}>
      <svg aria-hidden viewBox='0 0 320 200' preserveAspectRatio='none' className='absolute inset-0 h-full w-full'>
        <path d='M0 200 C90 150 150 215 320 96 V200 Z' fill='#000' opacity='.2' /><path d='M0 200 C120 182 190 214 320 142 V200 Z' fill='#000' opacity='.18' />
      </svg>
      <div className='relative min-w-0'>
        <div className='truncate text-[15px] font-bold leading-tight'>{bank?.name || 'Choose a bank'}</div>
        {card.nickname && <div className='truncate text-xs'>{card.nickname}</div>}
      </div>
      <svg aria-hidden viewBox='0 0 40 30' className='relative h-[17%] w-auto self-start'><rect width='40' height='30' rx='5' fill='#e8d9a0' /><path d='M0 10h13v10H0M40 10H27v10h13M13 0v30M27 0v30' fill='none' stroke='#8a7638' strokeWidth='1.4' /></svg>
      <div className='relative flex items-end justify-between gap-2'>
        <span className='min-w-0 text-xs font-semibold leading-tight'>{card.tier && <span className='block'>{cap(card.tier)}</span>}{cap(card.type)}</span>
        <span className='shrink-0 text-sm font-extrabold italic'>{NETWORK[card.network]}</span>
      </div>
    </div>
  )
}

// The bank's own shop logo when there is one, otherwise the shop's first letters.
export function ShopLogo({ src, name, className = 'h-14 w-14' }: { src?: string | null; name: string; className?: string }) {
  const [bad, setBad] = useState<string | null>(null)
  if (src && bad !== src) return <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-tile border border-line bg-white p-1 ${className}`}><img src={src} alt='' loading='lazy' decoding='async' referrerPolicy='no-referrer' onError={() => setBad(src)} className='max-h-full max-w-full object-contain' /></span>
  const letters = name.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
  return <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-tile bg-soft text-lg font-extrabold text-accent ${className}`}>{letters || '?'}</span>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className='block'><span className='mb-1.5 block text-sm font-semibold'>{label}</span>{children}{hint && <span className='mt-1.5 block text-xs text-muted'>{hint}</span>}</label>
}

export function Chip({ on, children, className = '', ...rest }: { on?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type='button' aria-pressed={!!on} className={`chip ${on ? 'chip-on' : ''} ${className}`} {...rest}>{children}</button>
}

// One choice out of a few, drawn as a single control.
export function Segmented<T extends string>({ label, value, options, onChange, disabled }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div role='group' aria-label={label} className='inline-flex max-w-full rounded-tile bg-sunk p-1'>
      {options.map(([v, text]) => <button key={v} type='button' disabled={disabled} aria-pressed={v === value} onClick={() => onChange(v)} className={`min-h-[38px] flex-1 whitespace-nowrap rounded-[9px] px-3.5 text-[13px] font-bold transition-colors disabled:opacity-60 ${v === value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>{text}</button>)}
    </div>
  )
}
