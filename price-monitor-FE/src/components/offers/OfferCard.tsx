import { useSearchParams } from 'react-router-dom'
import { Bookmark, CalendarDays, CreditCard } from 'lucide-react'
import type { Offer } from '../../types'
import { useCatalog, useSaveOffer } from '../../hooks/useData'
import { dealLabel, validity, whenLabel } from '../../utils/format'
import { BankMark } from '../ui/Bits'

export function useOpenOffer() {
  const [params, set] = useSearchParams()
  return (id: string | null) => { const p = new URLSearchParams(params); if (id) p.set('offer', id); else p.delete('offer'); set(p, { preventScrollReset: true }) }
}

export function EndsBadge({ days }: { days: number | null }) {
  if (days == null || days > 7) return null
  return <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${days <= 1 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'}`}>{days === 0 ? 'Last day' : days === 1 ? '1 day left' : `${days} days left`}</span>
}

export default function OfferCard({ offer: o }: { offer: Offer }) {
  const open = useOpenOffer(), { bank, data } = useCatalog(), save = useSaveOffer(), deal = dealLabel(o)
  const mine = o.cards.length
  return (
    <article className='panel relative flex flex-col p-4 transition hover:border-brandGreen hover:shadow-md'>
      <div className='mb-3 flex items-start gap-4'>
        <div className='flex w-20 shrink-0 flex-col items-center justify-center self-stretch rounded-md bg-brandGreen/10 px-1 py-3 text-center text-brandGreen-dark'>
          {deal.pre && <span className='mb-1 text-[11px] font-semibold leading-tight'>{deal.pre}</span>}
          <span className={`font-extrabold leading-none ${deal.big.length > 6 ? 'text-sm' : deal.big.length > 4 ? 'text-lg' : 'text-2xl'}`}>{deal.big}</span>
          <span className='mt-1 text-[11px] font-semibold leading-tight'>{deal.small}</span>
        </div>
        <div className='min-w-0 flex-1 pr-8'>
          <h3 className='font-semibold leading-snug text-brandBlack'>
            {/* The stretched button makes the whole card clickable with one tab stop. */}
            <button type='button' onClick={() => open(o._id)} className='line-clamp-2 text-left after:absolute after:inset-0 after:rounded-lg'>{o.merchant}</button>
          </h3>
          <p className='mt-0.5 line-clamp-2 text-sm text-gray-600'>{o.title}</p>
          <div className='mt-2 flex flex-wrap items-center gap-x-3 gap-y-1'><BankMark bank={bank(o.bankId)} name={o.bank} /><span className='text-xs text-gray-600'>{data?.categories[o.category]}</span></div>
        </div>
      </div>
      <div className='mt-auto flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-gray-700'>
        <span className='flex min-w-0 items-center gap-1.5'><CalendarDays className='h-3.5 w-3.5 shrink-0 text-gray-500' aria-hidden /><span className='truncate'>{!o.usableToday && o.bestDate ? `Next: ${whenLabel(o.bestDate)}` : validity(o)}</span></span>
        {o.daysLeft != null && o.daysLeft <= 7 ? <EndsBadge days={o.daysLeft} /> : mine > 0 && <span className='flex shrink-0 items-center gap-1 font-semibold text-brandGreen-text'><CreditCard className='h-3.5 w-3.5' aria-hidden />Your card</span>}
      </div>
      <button type='button' aria-pressed={o.saved} aria-label={`${o.saved ? 'Remove' : 'Save'} ${o.merchant} offer`} onClick={() => save.mutate({ id: o._id, on: !o.saved })}
        className='absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-brandGreen-text'>
        <Bookmark className={`h-5 w-5 ${o.saved ? 'fill-brandGreen-text text-brandGreen-text' : ''}`} />
      </button>
    </article>
  )
}
