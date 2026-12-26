import { useSearchParams } from 'react-router-dom'
import { Bookmark } from 'lucide-react'
import type { Offer } from '../../types'
import { useCards, useCatalog, useSaveOffer } from '../../hooks/useData'
import { cardName, dealLabel, validity, whenLabel } from '../../utils/format'
import { BankMark, ShopLogo } from '../ui/Bits'

export function useOpenOffer() {
  const [params, set] = useSearchParams()
  return (id: string | null) => { const p = new URLSearchParams(params); if (id) p.set('offer', id); else p.delete('offer'); set(p, { preventScrollReset: true }) }
}

export function EndsBadge({ days }: { days: number | null }) {
  if (days == null || days > 7) return null
  return <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${days <= 1 ? 'bg-badsoft text-bad' : 'bg-warnsoft text-warn'}`}>{days === 0 ? 'Last day' : days === 1 ? '1 day left' : `${days} days left`}</span>
}

export default function OfferCard({ offer: o, allMine }: { offer: Offer; allMine?: boolean }) {
  const open = useOpenOffer(), { bank } = useCatalog(), { data: cards = [] } = useCards(), save = useSaveOffer(), deal = dealLabel(o)
  const mine = cards.find(c => c._id === (o.cards.find(m => m.certainty === 'yes') || o.cards[0])?.id)
  return (
    <article className='offer panel p-4 transition-[border-color,box-shadow] hover:border-ink/40 hover:shadow-lg sm:p-5'>
      <div className='o-logo'><ShopLogo src={o.logo} name={o.merchant} /></div>
      <div className='o-main min-w-0 sm:mt-1.5'>
        <h3 className='font-bold leading-snug'>
          {/* The stretched button makes the whole card clickable with one tab stop. */}
          <button type='button' onClick={() => open(o._id)} className='line-clamp-2 text-left after:absolute after:inset-0 after:rounded-panel'>{o.merchant}</button>
        </h3>
        {o.title !== o.merchant && <p className='mt-0.5 line-clamp-1 text-sm text-muted sm:line-clamp-2'>{o.title}</p>}
      </div>
      <p className='o-deal pl-1 text-right sm:mt-5 sm:pl-0 sm:text-left'>
        {deal.pre && <span className='block text-[11px] font-bold leading-none text-muted sm:inline sm:text-sm'>up to </span>}
        <span className={`display inline-block ${deal.big.length > 6 ? 'text-lg sm:text-2xl' : 'text-2xl sm:text-[34px]'}`}>{deal.big}</span>
        <span className='block text-[11px] font-bold leading-tight text-muted sm:ml-1.5 sm:inline sm:text-sm'>{deal.small}</span>
      </p>
      <div className='o-foot flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 sm:mt-4 sm:border-t sm:border-line sm:pt-3.5'>
        <BankMark bank={bank(o.bankId)} name={o.bank} />
        {mine && <span className='sr-only'>Works with your {cardName(mine, bank(mine.bankId)?.short)}</span>}
        {o.daysLeft != null && o.daysLeft <= 7 ? <EndsBadge days={o.daysLeft} /> : <span className='min-w-0 truncate text-xs text-muted'>{!o.usableToday && o.bestDate ? `Next ${whenLabel(o.bestDate)}` : validity(o)}</span>}
        {mine && !allMine && <span className='ml-auto rounded-md bg-soft px-2 py-0.5 text-xs font-bold text-accent'>Your card</span>}
      </div>
      <button type='button' aria-pressed={o.saved} aria-label={`${o.saved ? 'Remove' : 'Save'} ${o.merchant} offer`} onClick={() => save.mutate({ id: o._id, on: !o.saved })}
        className='absolute right-2.5 top-2.5 hidden h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sunk hover:text-ink sm:flex'>
        <Bookmark className={`h-5 w-5 ${o.saved ? 'fill-accent text-accent' : ''}`} />
      </button>
    </article>
  )
}
