import React from 'react'
import { Wifi } from 'lucide-react'
import type { Bank, UserCard } from '../../types'
import { NETWORK, cap } from '../../utils/format'

export function BankMark({ bank, name }: { bank?: Bank; name?: string }) {
  return (
    <span className='inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-gray-700'>
      <span aria-hidden className='h-2.5 w-2.5 shrink-0 rounded-sm' style={{ background: bank?.color || '#6b7280' }} />
      <span className='truncate'>{bank?.short || name}</span>
    </span>
  )
}

export function CardVisual({ card, bank }: { card: Pick<UserCard, 'type' | 'network' | 'tier' | 'nickname'>; bank?: Bank }) {
  return (
    <div className='flex aspect-[1.6] w-full flex-col justify-between rounded-xl p-5 text-white shadow-md' style={{ background: bank?.color || '#374151' }}>
      <div className='flex items-start justify-between gap-2'>
        <div className='min-w-0'>
          <div className='truncate text-base font-bold'>{bank?.name || 'Choose a bank'}</div>
          <div className='truncate text-xs text-white'>{card.nickname || (card.type === 'credit' ? 'Credit card' : 'Debit card')}</div>
        </div>
        <Wifi className='h-5 w-5 rotate-90 opacity-80' aria-hidden />
      </div>
      <div aria-hidden className='h-7 w-10 rounded bg-white/30' />
      <div className='flex items-end justify-between gap-2 text-sm font-semibold'>
        <span className='text-xs font-medium text-white'>{[cap(card.tier), cap(card.type)].filter(Boolean).join(' ')}</span>
        <span>{NETWORK[card.network]}</span>
      </div>
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className='block'><span className='mb-1.5 block text-sm font-medium text-brandBlack'>{label}</span>{children}{hint && <span className='mt-1 block text-xs text-gray-600'>{hint}</span>}</label>
}

export function Chip({ on, children, ...rest }: { on?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type='button' aria-pressed={!!on} className={`chip ${on ? 'chip-on' : ''}`} {...rest}>{children}</button>
}
