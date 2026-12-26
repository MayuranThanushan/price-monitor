import React from 'react'
import type { Bank, Offer, UserCard } from '../../types'
import type { Comparison } from '../../api'
import { CardVisual } from '../ui/Bits'
import { cardName, dealLabel, dealShort, longDay, rs, short, today, whenLabel } from '../../utils/format'

type Look = (id: string) => Pick<Bank, 'name' | 'short' | 'color' | 'url' | 'automatic'> | Pick<Bank, 'name' | 'short' | 'color'> | undefined
export const cardFor = (o: Offer, cards: UserCard[]) => cards.find(c => c._id === (o.cards.find(m => m.certainty === 'yes') || o.cards[0])?.id)
export const gain = (o: Offer, amount: number | null) => (o.discountType === 'other' ? 'See offer' : amount && o.saving != null ? `${o.approximate ? 'up to ' : ''}${rs(o.saving)}` : dealLabel(o).text)

// The answer itself: one card, one number, one day.
export function Answer({ r, cards, bank, children }: { r: Comparison; cards: UserCard[]; bank: Look; children?: React.ReactNode }) {
  const best = r.best, card = best && cardFor(best, cards)
  if (!best || !card) return null
  const b = bank(card.bankId), deal = dealLabel(best), money = !!r.amount && best.saving != null, later = r.bestAnyDay
  const wait = later && later._id !== best._id && later.bestDate && later.bestDate > (r.date || today()) ? later : null
  const check = best.cards.find(m => m.id === card._id && m.certainty === 'check')
  return (
    <section aria-label='Best card' className='on-night overflow-hidden rounded-[22px] bg-night text-white'>
      <div className='grid gap-5 p-5 sm:p-8 md:grid-cols-[minmax(0,340px)_1fr] md:gap-10 lg:p-10'>
        <div className='animate-rise mx-auto w-full max-w-[230px] md:max-w-none'><CardVisual card={card} bank={b} className='shadow-[0_24px_50px_-12px_rgba(0,0,0,.8)]' /></div>
        <div className='flex flex-col'>
          <h2 className='text-lg font-bold sm:text-xl'>Use your {cardName(card, b?.short)}</h2>
          <p className='display mt-2 text-[44px] text-leaf sm:text-[64px]'>{money ? <><span className='text-[.42em] tracking-tight'>{best.approximate ? 'Save up to ' : 'Save '}</span>{rs(best.saving!)}</> : <>{deal.pre && <span className='text-[.42em] tracking-tight'>{deal.pre} </span>}{deal.big} <span className='text-[.42em] tracking-tight'>{deal.small}</span></>}</p>
          <p className='mt-3 text-[15px] text-white/85'>{money && !best.approximate && !/cash ?back/i.test(`${best.discountType} ${best.title}`) && `Pay ${rs(r.amount! - best.saving!)} on a ${rs(r.amount!)} bill. `}{best.title}</p>
          {best.note && <p className='mt-1 text-sm text-white/75'>{best.note}</p>}
          <p className='mt-4 text-[15px] font-bold'>{best.bestDate === today() ? 'Works today' : `Go on ${longDay(best.bestDate!)}`}{best.validTo && <span className='font-medium text-white/75'>, ends {whenLabel(best.validTo).replace(/^To/, 'to')}</span>}</p>
          {check && <p className='mt-2 text-sm font-medium text-amber-300'>{check.note}. Check this before you pay.</p>}
          {wait && <p className='mt-4 rounded-tile bg-white/10 px-4 py-3 text-sm'><strong>Better if you can wait:</strong> {gain(wait, r.amount)} on {longDay(wait.bestDate!)}{cardFor(wait, cards)?._id !== card._id && <> with your {cardName(cardFor(wait, cards)!, bank(wait.bankId)?.short)}</>}.</p>}
          {children && <div className='mt-auto flex flex-wrap gap-2 pt-6'>{children}</div>}
        </div>
      </div>
    </section>
  )
}

// The next two weeks at this shop. Height shows the size of the saving, and each day names the bank.
export function DayStrip({ r, cards, bank, picked, onPick }: { r: Comparison; cards: UserCard[]; bank: Look; picked: string | null; onPick: (date: string) => void }) {
  const size = (d: Comparison['days'][number]) => (d.best ? (r.amount && d.best.saving != null ? d.best.saving : d.best.discountValue || 1) : 0)
  const max = Math.max(...r.days.map(size), 1)
  return (
    <div className='rail !mx-0 !gap-1 !px-0' role='group' aria-label={`Best card at ${r.merchant} each day`}>
      {r.days.map(d => {
        const on = d.date === picked, top = size(d) === max && !!d.best, c = cards.find(x => x._id === d.best?.cardId), value = d.best ? (r.amount && d.best.saving != null ? short(d.best.saving) : dealShort(d.best)) : ''
        return (
          <button key={d.date} type='button' disabled={!d.best} aria-pressed={on} onClick={() => onPick(d.date)} aria-label={`${longDay(d.date)}: ${d.best ? `${r.amount && d.best.saving != null ? rs(d.best.saving) : dealLabel(d.best).text} with ${c ? cardName(c, bank(c.bankId)?.short) : bank(d.best.bankId)?.short}` : 'no offer for your cards'}`}
            className={`flex min-w-[56px] flex-1 snap-start flex-col items-center rounded-tile border-2 px-1 pb-2 pt-2 ${on ? 'border-ink bg-surface' : 'border-transparent enabled:hover:bg-sunk'}`}>
            <span className='flex h-28 w-full flex-col items-center justify-end'>
              <span className={`mb-1 text-[13px] font-extrabold ${top ? 'text-ink' : 'text-muted'}`}>{value || '–'}</span>
              <span aria-hidden className={`animate-grow w-6 rounded-t-[4px] ${top ? 'bg-fill' : 'bg-fill/35'}`} style={{ height: d.best ? Math.max(6, (size(d) / max) * 80) : 2 }} />
            </span>
            <span className='mt-2 text-xs font-semibold text-muted'>{d.date === today() ? 'Today' : longDay(d.date).slice(0, 3)}</span>
            <span className='text-[15px] font-extrabold'>{+d.date.slice(8)}</span>
            <span className='mt-1.5 flex max-w-full flex-col items-center gap-1 text-[11px] font-semibold text-muted'>{d.best && <span aria-hidden className='h-2.5 w-4 shrink-0 rounded-[2px]' style={{ background: bank(d.best.bankId)?.color }} />}<span className='max-w-full truncate'>{d.best ? bank(d.best.bankId)?.short : ''}</span></span>
          </button>)
      })}
    </div>
  )
}
