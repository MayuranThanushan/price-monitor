import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bookmark, CalendarPlus, CheckCircle2, ExternalLink, HelpCircle, Scale, Share2 } from 'lucide-react'
import type { Channel, OfferDetail } from '../../types'
import { notifications, offers, reminders } from '../../api'
import { useAction, useCards, useCatalog, useSaveOffer } from '../../hooks/useData'
import { useToast } from '../../context/ToastStore'
import { CHANNEL, NETWORK, addDays, cap, cardName, dealLabel, longDay, rs, shortDay, today, validity, whenLabel } from '../../utils/format'
import { useOpenOffer } from './OfferCard'
import Dialog from '../ui/Dialog'
import Button from '../ui/Button'
import { BankMark, Chip, Field, ShopLogo } from '../ui/Bits'
import { ErrorState, Skeleton } from '../ui/StateBlock'

const icsText = (s: string) => s.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n')
function downloadIcs(o: OfferDetail, date: string) {
  const d = (s: string) => s.replace(/-/g, '')
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Price Monitor//EN', 'BEGIN:VEVENT', `UID:${o._id}-${date}@price-monitor`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${d(date)}`, `DTEND;VALUE=DATE:${d(addDays(date, 1))}`, `SUMMARY:${icsText(`${o.merchant}: ${o.title} (${o.bank})`)}`, `DESCRIPTION:${icsText(o.sourceUrl || '')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), a = document.createElement('a')
  a.href = url; a.download = 'card-offer.ics'; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ReminderForm({ offer }: { offer: OfferDetail }) {
  const { data: st } = useQuery(['notifications'], notifications.status)
  const [onDate, setOnDate] = useState(offer.bestDate || today()), [daysBefore, setDays] = useState(0), [picked, setPicked] = useState<Channel[] | null>(null)
  const usable = (c: Channel) => !!st?.channels[c] && (c === 'email' || (c === 'push' ? st.devices > 0 : st.phoneVerified))
  const channels = (picked || st?.notify.channels || []).filter(usable)
  const add = useAction(reminders.create, { done: 'Reminder set', refresh: ['reminders', 'offer', 'home', 'calendar'] })
  const none = st && !(Object.keys(CHANNEL) as Channel[]).some(usable)
  if (none) return <div className='rounded-tile bg-sunk p-4 text-sm'><p>Turn on phone notifications to get reminders. They are free and take one tap.</p><Button size='sm' className='mt-3' to='/settings#reminders'>Turn on</Button></div>
  return (
    <form className='space-y-4' onSubmit={e => { e.preventDefault(); add.mutate({ offerId: offer._id, onDate, daysBefore, channels }) }}>
      <div className='grid grid-cols-2 gap-3'>
        <Field label='Day to use it'><input type='date' required className='field' min={today()} max={offer.validTo || undefined} value={onDate} onChange={e => setOnDate(e.target.value)} /></Field>
        <Field label='Remind me'><select className='field' value={daysBefore} onChange={e => setDays(+e.target.value)}><option value={0}>That morning</option><option value={1}>1 day before</option><option value={2}>2 days before</option><option value={7}>1 week before</option></select></Field>
      </div>
      <div role='group' aria-label='Send by' className='flex flex-wrap gap-2'>
        {(Object.keys(CHANNEL) as Channel[]).filter(c => st?.channels[c]).map(c => usable(c)
          ? <Chip key={c} on={channels.includes(c)} onClick={() => setPicked(channels.includes(c) ? channels.filter(x => x !== c) : [...channels, c])}>{CHANNEL[c]}</Chip>
          : <Link key={c} to='/settings#reminders' className='chip border-dashed !text-muted'>{CHANNEL[c]}: {c === 'push' ? 'turn on' : 'add number'}</Link>)}
      </div>
      <Button type='submit' className='w-full' loading={add.isLoading} disabled={!channels.length}>Set reminder</Button>
    </form>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className='flex justify-between gap-4 py-2.5 text-sm'><dt className='text-muted'>{label}</dt><dd className='text-right font-medium'>{children}</dd></div>
}

function Body({ o }: { o: OfferDetail }) {
  const { bank } = useCatalog(), { data: cards = [] } = useCards(), save = useSaveOffer(), { showToast } = useToast(), deal = dealLabel(o)
  const who = [o.networks.map(n => NETWORK[n]).join(' or '), o.tiers.map(cap).join(', '), o.cardTypes.join(' and ')].filter(Boolean).join(' ')
  const share = async () => {
    const text = `${o.merchant}: ${o.title} (${o.bank})`
    try { if (navigator.share) await navigator.share({ title: text, url: o.sourceUrl || location.href }); else { await navigator.clipboard.writeText(`${text} ${o.sourceUrl || ''}`); showToast('Copied to clipboard', 'success') } } catch { /* closed by the user */ }
  }
  return (
    <div className='space-y-6'>
      <div className='flex items-center gap-4'>
        <ShopLogo src={o.logo} name={o.merchant} className='h-[72px] w-[72px]' />
        <div className='min-w-0'><h3 className='text-xl font-extrabold leading-tight tracking-tight'>{o.merchant}</h3><BankMark bank={bank(o.bankId)} name={o.bank} />{o.location && <p className='text-xs text-muted'>{o.location}</p>}</div>
      </div>
      <p className='display !mt-5 text-[44px]'>{deal.pre && <span className='text-[.42em]'>{deal.pre} </span>}{deal.big} <span className='text-[.42em]'>{deal.small}</span></p>
      <p className='!mt-3 text-[15px]'>{o.title}{o.description && o.description !== o.title && <span className='mt-1 block text-muted'>{o.description}</span>}</p>

      <div className={`rounded-tile p-4 text-sm ${o.cards.length ? 'bg-soft' : 'bg-sunk'}`}>
        {o.cards.length ? o.cards.map(m => { const c = cards.find(x => x._id === m.id); return c && (
          <div key={m.id} className='flex items-start gap-2 py-0.5'>{m.certainty === 'yes' ? <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0 text-accent' aria-hidden /> : <HelpCircle className='mt-0.5 h-4 w-4 shrink-0 text-warn' aria-hidden />}
            <span><span className='font-semibold'>{cardName(c, bank(c.bankId)?.short)}</span>{m.certainty === 'check' && <span className='block text-xs text-ink'>{m.note}. Set your card level in your wallet to be sure.</span>}</span></div>) })
          : <span>None of your cards qualify. This needs a {bank(o.bankId)?.name || o.bank} {who} card.</span>}
      </div>

      <dl className='divide-y divide-line border-y border-line'>
        <Row label='Best day'>{o.bestDate ? whenLabel(o.bestDate) : 'No more days left'}</Row>
        <Row label='Runs'>{validity(o)}</Row>
        <Row label='Cards'>{who.charAt(0).toUpperCase() + who.slice(1)}</Row>
        {o.minSpend && <Row label='Minimum bill'>{rs(o.minSpend)}</Row>}
        {o.maxDiscount && <Row label='Most you can save'>{rs(o.maxDiscount)}</Row>}
        {o.maxBill && <Row label='Bill limit'>{rs(o.maxBill)}</Row>}
        {o.installmentMonths && <Row label='Instalments'>Up to {o.installmentMonths} months</Row>}
      </dl>

      <div className='grid grid-cols-2 gap-2'>
        <Button variant='outline' size='sm' aria-pressed={o.saved} leftIcon={<Bookmark className={`h-4 w-4 ${o.saved ? 'fill-accent text-accent' : ''}`} />} onClick={() => save.mutate({ id: o._id, on: !o.saved })}>{o.saved ? 'Saved' : 'Save'}</Button>
        <Button variant='outline' size='sm' leftIcon={<Share2 className='h-4 w-4' />} onClick={share}>Share</Button>
        {o.bestDate && <Button variant='outline' size='sm' leftIcon={<CalendarPlus className='h-4 w-4' />} onClick={() => downloadIcs(o, o.bestDate!)}>Add to calendar</Button>}
        <Button variant='outline' size='sm' leftIcon={<Scale className='h-4 w-4' />} to={`/compare?merchant=${encodeURIComponent(o.merchant)}`}>Compare cards</Button>
      </div>

      {o.bestDate && <section><h3 className='mb-3 font-semibold'>Remind me</h3>
        {o.reminders.filter(r => r.status === 'pending').map(r => <p key={r._id} className='mb-3 flex items-center gap-2 text-sm text-accent'><CheckCircle2 className='h-4 w-4' aria-hidden />Reminder set for {longDay(r.onDate)}</p>)}
        <ReminderForm offer={o} /></section>}

      {o.terms && <details className='text-sm'><summary className='cursor-pointer font-semibold'>Terms from the bank</summary><p className='mt-2 whitespace-pre-line text-ink'>{o.terms}</p></details>}
      <div className='text-xs text-muted'>
        {o.sourceUrl && <a href={o.sourceUrl} target='_blank' rel='noreferrer' className='mb-1 inline-flex min-h-[38px] items-center gap-1.5 text-sm'>See it on the bank's site<ExternalLink className='h-3.5 w-3.5' aria-hidden /></a>}
        <p>Read automatically from the bank's page. First seen {shortDay(o.firstSeenAt.slice(0, 10))}. Check the terms before you pay.</p>
      </div>
    </div>
  )
}

// Opens over any page from the ?offer= address, so offers can be linked from reminders.
export default function OfferDrawer() {
  const [params] = useSearchParams(), id = params.get('offer'), open = useOpenOffer()
  const q = useQuery(['offer', id], () => offers.detail(id!), { enabled: !!id, retry: 1 })
  if (!id) return null
  return <Dialog key={id} side title='Offer' onClose={() => open(null)}>{q.data ? <Body key={q.data._id} o={q.data} /> : q.isError ? <ErrorState error={q.error} retry={q.refetch} /> : <Skeleton rows={4} />}</Dialog>
}
