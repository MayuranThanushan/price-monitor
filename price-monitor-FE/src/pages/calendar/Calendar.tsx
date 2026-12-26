import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BellRing, CalendarClock, ChevronLeft, ChevronRight, Hourglass } from 'lucide-react'
import { offers, type BriefOffer } from '../../api'
import { useCards, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import Button from '../../components/ui/Button'
import { BankMark } from '../../components/ui/Bits'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { useOpenOffer } from '../../components/offers/OfferCard'
import { addDays, longDay, monthName, today } from '../../utils/format'

function List({ title, icon, items, count }: { title: string; icon: React.ReactNode; items: BriefOffer[]; count: number }) {
  const open = useOpenOffer(), { bank } = useCatalog()
  if (!count) return null
  return <div className='mt-5'><h3 className='flex items-center gap-2 text-sm font-semibold'>{icon}{title} ({count})</h3>
    <ul className='mt-2 divide-y divide-gray-100'>{items.map(o => <li key={o._id}><button type='button' onClick={() => open(o._id)} className='w-full rounded px-2 py-2.5 text-left hover:bg-gray-50'><span className='block truncate text-sm font-medium'>{o.merchant}</span><span className='block truncate text-xs text-gray-600'>{o.title}</span><BankMark bank={bank(o.bankId)} name={o.bank} /></button></li>)}</ul>
    {count > items.length && <p className='px-2 pt-1 text-xs text-gray-600'>and {count - items.length} more</p>}</div>
}

export default function CalendarPage() {
  const [month, setMonth] = useState(today().slice(0, 7)), [picked, setPicked] = useState(today()), { data: cards } = useCards()
  const { data, isLoading, isError, error, refetch } = useQuery(['calendar', month], () => offers.calendar(month), { keepPreviousData: true })
  const move = (n: number) => { const m = addDays(`${month}-01`, n > 0 ? 31 : -1).slice(0, 7); setMonth(m); setPicked(m === today().slice(0, 7) ? today() : `${m}-01`) }
  const lead = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7, sel = data?.days.find(d => d.date === picked)
  return (
    <PageContainer title='Calendar' description='Days when your cards have special-day offers, and the last day of offers.'
      actions={<><Button variant='outline' size='sm' aria-label='Previous month' disabled={month <= today().slice(0, 7)} onClick={() => move(-1)}><ChevronLeft className='h-4 w-4' /></Button><span className='min-w-[140px] text-center font-semibold' aria-live='polite'>{monthName(month)}</span><Button variant='outline' size='sm' aria-label='Next month' onClick={() => move(1)}><ChevronRight className='h-4 w-4' /></Button></>}>
      {isLoading && <Skeleton rows={1} className='h-96' />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {cards?.length === 0 && <EmptyState title='Add a card to fill your calendar' action={<Button to='/cards'>Add a card</Button>} />}
      {data && !!cards?.length && <div className='grid items-start gap-6 lg:grid-cols-[1fr_320px]'>
        <div className='panel p-2 sm:p-4'>
          <div aria-hidden className='grid grid-cols-7 pb-2 text-center text-xs font-semibold text-gray-600'>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}</div>
          <div className='grid grid-cols-7 gap-1'>
            {data.days.map((d, i) => { const past = d.date < today(), on = d.date === picked; return (
              <button key={d.date} type='button' disabled={past && !d.reminders.length} aria-pressed={on} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined} onClick={() => setPicked(d.date)}
                aria-label={`${longDay(d.date)}: ${d.special.count} special-day offers, ${d.ending.count} ending, ${d.reminders.length} reminders`}
                className={`flex min-h-[60px] flex-col items-start rounded-md border p-1.5 text-left sm:min-h-[84px] sm:p-2 ${on ? 'border-brandGreen-text ring-1 ring-brandGreen-text' : 'border-gray-100 hover:border-gray-300'} ${past ? 'bg-gray-50 text-gray-500' : 'bg-white'}`}>
                <span className={`text-sm font-semibold ${d.date === today() ? 'flex h-6 w-6 items-center justify-center rounded-full bg-brandGreen-text text-white' : ''}`}>{+d.date.slice(8)}</span>
                <span className='mt-auto flex flex-wrap gap-1 text-[11px] font-semibold leading-none'>
                  {d.special.count > 0 && <span className='rounded bg-brandGreen/15 px-1 py-0.5 text-brandGreen-dark'>{d.special.count}<span className='hidden xl:inline'> special</span></span>}
                  {d.ending.count > 0 && <span className='rounded bg-amber-100 px-1 py-0.5 text-amber-900'>{d.ending.count}<span className='hidden xl:inline'> end</span></span>}
                  {d.reminders.length > 0 && <BellRing className='h-3 w-3 text-brandGreen-text' />}
                </span>
              </button>) })}
          </div>
          <div className='mt-4 flex flex-wrap gap-4 px-1 text-xs text-gray-700'><span className='flex items-center gap-1.5'><span className='h-3 w-3 rounded bg-brandGreen/30' />Special-day offers</span><span className='flex items-center gap-1.5'><span className='h-3 w-3 rounded bg-amber-200' />Offers ending</span><span className='flex items-center gap-1.5'><BellRing className='h-3 w-3 text-brandGreen-text' />Your reminder</span></div>
        </div>
        {sel && <section aria-live='polite' className='panel p-5'><h2 className='font-semibold'>{longDay(sel.date)}</h2>
          <List title='Your reminders' icon={<BellRing className='h-4 w-4 text-brandGreen-text' aria-hidden />} items={sel.reminders.map(r => r.offer)} count={sel.reminders.length} />
          <List title='Only on certain days' icon={<CalendarClock className='h-4 w-4 text-brandGreen-text' aria-hidden />} items={sel.special.top} count={sel.special.count} />
          <List title='Last day' icon={<Hourglass className='h-4 w-4 text-amber-700' aria-hidden />} items={sel.ending.top} count={sel.ending.count} />
          {!sel.special.count && !sel.ending.count && !sel.reminders.length && <p className='mt-3 text-sm text-gray-600'>Nothing special this day. Your everyday offers still apply.</p>}
        </section>}
      </div>}
    </PageContainer>
  )
}
