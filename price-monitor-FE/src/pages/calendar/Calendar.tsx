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
    <ul className='mt-2 divide-y divide-line'>{items.map(o => <li key={o._id}><button type='button' onClick={() => open(o._id)} className='w-full rounded px-2 py-2.5 text-left hover:bg-sunk/60'><span className='block truncate text-sm font-medium'>{o.merchant}</span><span className='block truncate text-xs text-muted'>{o.title}</span><BankMark bank={bank(o.bankId)} name={o.bank} /></button></li>)}</ul>
    {count > items.length && <p className='px-2 pt-1 text-xs text-muted'>and {count - items.length} more</p>}</div>
}

export default function CalendarPage() {
  const [month, setMonth] = useState(today().slice(0, 7)), [picked, setPicked] = useState(today()), { data: cards } = useCards()
  const { data, isLoading, isError, error, refetch } = useQuery(['calendar', month], () => offers.calendar(month), { keepPreviousData: true })
  const move = (n: number) => { const m = addDays(`${month}-01`, n > 0 ? 31 : -1).slice(0, 7); setMonth(m); setPicked(m === today().slice(0, 7) ? today() : `${m}-01`) }
  const rest = (data?.days || []).filter(d => addDays(d.date, 6 - (new Date(`${d.date}T00:00:00Z`).getUTCDay() + 6) % 7) >= today()), first = rest[0]?.date || `${month}-01`
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7, sel = data?.days.find(d => d.date === picked)
  return (
    <PageContainer section='plan' title='Plan' description='Days when your cards have special-day offers, and the last day of offers.'
      actions={<><Button variant='outline' size='sm' aria-label='Previous month' disabled={month <= today().slice(0, 7)} onClick={() => move(-1)}><ChevronLeft className='h-4 w-4' /></Button><span className='min-w-[140px] text-center font-semibold' aria-live='polite'>{monthName(month)}</span><Button variant='outline' size='sm' aria-label='Next month' onClick={() => move(1)}><ChevronRight className='h-4 w-4' /></Button></>}>
      {isLoading && <Skeleton rows={1} className='h-96' />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {cards?.length === 0 && <EmptyState title='Add a card to fill your calendar' action={<Button to='/welcome'>Add my cards</Button>} />}
      {data && !!cards?.length && <div className='grid items-start gap-6 lg:grid-cols-[1fr_320px]'>
        <div className='panel p-2 sm:p-4'>
          <div aria-hidden className='grid grid-cols-7 pb-2 text-center text-xs font-semibold text-muted'>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}</div>
          <div className='grid grid-cols-7 gap-1'>
            {rest.map((d, i) => { const past = d.date < today(), on = d.date === picked; return (
              <button key={d.date} type='button' disabled={past && !d.reminders.length} aria-pressed={on} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined} onClick={() => setPicked(d.date)}
                aria-label={`${longDay(d.date)}: ${d.special.count} special-day offers, ${d.ending.count} ending, ${d.reminders.length} reminders`}
                className={`flex min-h-[60px] flex-col items-start rounded-tile border p-1.5 text-left sm:min-h-[92px] sm:p-2 ${on ? 'border-ink ring-1 ring-ink' : 'border-line hover:border-ink/40'} ${past ? 'border-transparent bg-transparent text-muted' : 'bg-surface'}`}>
                <span className={`text-[15px] font-extrabold ${d.date === today() ? 'flex h-6 w-6 items-center justify-center rounded-full bg-fill text-white' : ''}`}>{+d.date.slice(8)}</span>
                <span className='mt-auto flex flex-wrap gap-1 text-[11px] font-semibold leading-none'>
                  {d.special.count > 0 && <span className='rounded bg-soft px-1 py-0.5 text-accent'>{d.special.count}<span className='hidden xl:inline'> special</span></span>}
                  {d.ending.count > 0 && <span className='rounded bg-warnsoft px-1 py-0.5 text-warn'>{d.ending.count}<span className='hidden xl:inline'> end</span></span>}
                  {d.reminders.length > 0 && <BellRing className='h-3 w-3 text-accent' />}
                </span>
              </button>) })}
          </div>
          <div className='mt-4 flex flex-wrap gap-4 px-1 text-xs text-ink'><span className='flex items-center gap-1.5'><span className='h-3 w-3 rounded bg-soft ring-1 ring-accent/50' />Special-day offers</span><span className='flex items-center gap-1.5'><span className='h-3 w-3 rounded bg-amber-200' />Offers ending</span><span className='flex items-center gap-1.5'><BellRing className='h-3 w-3 text-accent' />Your reminder</span></div>
        </div>
        {sel && <section aria-live='polite' className='panel p-5'><h2 className='text-xl font-extrabold tracking-tight'>{longDay(sel.date)}</h2>
          <List title='Your reminders' icon={<BellRing className='h-4 w-4 text-accent' aria-hidden />} items={sel.reminders.map(r => r.offer)} count={sel.reminders.length} />
          <List title='Only on certain days' icon={<CalendarClock className='h-4 w-4 text-accent' aria-hidden />} items={sel.special.top} count={sel.special.count} />
          <List title='Last day' icon={<Hourglass className='h-4 w-4 text-warn' aria-hidden />} items={sel.ending.top} count={sel.ending.count} />
          {!sel.special.count && !sel.ending.count && !sel.reminders.length && <p className='mt-3 text-sm text-muted'>Nothing special this day. Your everyday offers still apply.</p>}
        </section>}
      </div>}
    </PageContainer>
  )
}
