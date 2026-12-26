import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BellRing, ChevronRight, Plus, X } from 'lucide-react'
import type { Offer, UserCard } from '../../types'
import { offers, shops as shopApi, type Home, type ShopRow } from '../../api'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'
import SectionClean from '../../components/ui/SectionClean'
import OfferCard, { EndsBadge, useOpenOffer } from '../../components/offers/OfferCard'
import { AskForm, askUrl } from '../../components/offers/Ask'
import MerchantInput from '../../components/offers/MerchantInput'
import Dialog from '../../components/ui/Dialog'
import Button from '../../components/ui/Button'
import { BankMark, CardVisual, ShopLogo } from '../../components/ui/Bits'
import { useAction, useCards, useCatalog } from '../../hooks/useData'
import { dealLabel, longDay, rs, whenLabel } from '../../utils/format'

const SeeAll = ({ to }: { to: string }) => <Link to={to} className='link flex min-h-[40px] shrink-0 items-center gap-0.5 text-sm'>See all<ChevronRight className='h-4 w-4' aria-hidden /></Link>

// Your cards, fanned like the ones in a real wallet.
function Stack({ cards }: { cards: UserCard[] }) {
  const { bank } = useCatalog(), shown = cards.slice(0, 4)
  return (
    <Link to='/cards' aria-label={`Your wallet, ${cards.length} card${cards.length === 1 ? '' : 's'}`} className='group relative hidden h-[270px] w-[330px] shrink-0 self-end lg:block'>
      {shown.map((c, i) => <span key={c._id} className='absolute left-0 w-full transition-transform duration-300 group-hover:-translate-y-1.5' style={{ top: i * 46, rotate: `${(i - (shown.length - 1) / 2) * -1.6}deg` }}><CardVisual card={c} bank={bank(c.bankId)} className='shadow-[0_-10px_30px_-8px_rgba(0,0,0,.7)]' /></span>)}
    </Link>
  )
}

function Stats({ h }: { h: Home }) {
  const items: [string, React.ReactNode, string][] = [['/offers?mine=1', h.myOffers.toLocaleString('en-US'), 'for your cards'], ...(h.newCount < h.myOffers ? [['/offers?mine=1&sort=new', h.newCount.toLocaleString('en-US'), 'new this week'] as [string, React.ReactNode, string]] : []), ['/offers?mine=1&sort=ending', h.endingCount.toLocaleString('en-US'), 'end in 7 days'], ['/savings', rs(h.savedThisMonth), 'saved this month']]
  return <ul className='grid grid-cols-2 gap-y-4 border-t border-white/15 pt-5 sm:flex sm:gap-10'>{items.map(([to, n, label]) => <li key={to}><Link to={to} className='group block'><span className='block text-2xl font-extrabold tracking-tight'>{n}</span><span className='text-sm text-white/75 underline-offset-4 group-hover:underline'>{label}</span></Link></li>)}</ul>
}

function ShopLine({ s, onRemove }: { s: ShopRow; onRemove: () => void }) {
  const { bank } = useCatalog()
  const deal = (o: Offer) => { const d = dealLabel(o); return <>{d.pre && <span className='text-xs font-bold text-muted'>{d.pre.toLowerCase()} </span>}<span className='text-2xl font-extrabold tracking-tight'>{d.big}</span> <span className='text-xs font-bold text-muted'>{d.small}</span></> }
  // A row on phones, a tile on wider screens.
  return (
    <li className='panel grid grid-cols-[48px_1fr_auto] items-center gap-x-3 p-3 hover:border-ink/40 sm:grid-cols-[48px_1fr] sm:content-start sm:p-4'>
      <ShopLogo src={s.logo} name={s.name} className='h-12 w-12' />
      <div className='min-w-0 sm:pr-8'><Link to={askUrl(s.name)} className='line-clamp-2 font-bold leading-snug after:absolute after:inset-0 after:rounded-panel'>{s.name}</Link>
        {s.later && <p className='truncate text-xs text-muted sm:hidden'><strong className='text-ink'>{whenLabel(s.later.bestDate!)}:</strong> {dealLabel(s.later).text}, {bank(s.later.bankId)?.short}</p>}</div>
      <div className='text-right sm:col-span-2 sm:mt-4 sm:text-left'>
        {s.today ? <><div className='whitespace-nowrap leading-tight'>{deal(s.today)}</div><div className='mt-0.5 flex items-center justify-end gap-2 sm:justify-start'><span className='hidden text-xs font-semibold text-accent sm:inline'>Today</span><BankMark bank={bank(s.today.bankId)} name={s.today.bank} /></div></> : <p className='max-w-[110px] text-xs font-semibold text-muted sm:max-w-none sm:text-sm'>{s.later ? 'Nothing today' : 'No offers for your cards now'}</p>}
      </div>
      {s.later && <p className='col-span-2 mt-3 hidden border-t border-line pt-3 text-sm sm:block'><strong>{whenLabel(s.later.bestDate!)}:</strong> {dealLabel(s.later).text} <span className='text-muted'>with {bank(s.later.bankId)?.short}</span></p>}
      <button type='button' aria-label={`Remove ${s.name} from my shops`} onClick={onRemove} className='absolute right-1.5 top-1.5 hidden h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sunk hover:text-ink sm:flex'><X className='h-4 w-4' /></button>
    </li>
  )
}

function MyShops({ rows }: { rows: ShopRow[] }) {
  const [adding, setAdding] = useState(false), [text, setText] = useState(''), REFRESH = { refresh: ['home', 'compare'] }
  const add = useAction((name: string) => shopApi.add(name), { ...REFRESH, after: () => { setAdding(false); setText('') } }), remove = useAction((key: string) => shopApi.remove(key), REFRESH)
  const { data: popular = [] } = useQuery(['merchants', 'mine', ''], () => offers.merchants(''), { enabled: !rows.length || adding })
  const have = new Set(rows.map(r => r.key)), ideas = popular.filter(m => !have.has(m.key)).slice(0, 8)
  const Ideas = <ul className='flex flex-wrap gap-2'>{ideas.map(m => <li key={m.key}><button type='button' disabled={add.isLoading} onClick={() => add.mutate(m.name)} className='chip !pl-1.5'><ShopLogo src={m.logo} name={m.name} className='!h-8 !w-8 !rounded-full !text-xs' />{m.name}<Plus className='h-3.5 w-3.5 text-accent' aria-hidden /></button></li>)}</ul>
  return (
    <SectionClean title='My shops' description={rows.length ? 'Your best card at each place today, and a better day if there is one.' : 'Pick the places you go to most. You will see your best card at each one every day.'} actions={rows.length > 0 && rows.length < 12 && <Button variant='outline' size='sm' leftIcon={<Plus className='h-4 w-4' />} onClick={() => setAdding(true)}>Add shop</Button>}>
      {rows.length ? <ul className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>{rows.map(s => <ShopLine key={s.key} s={s} onRemove={() => remove.mutate(s.key)} />)}</ul>
        : <div className='panel p-4 sm:p-5'>{Ideas}<Button variant='outline' size='sm' className='mt-4' onClick={() => setAdding(true)}>Find another shop</Button></div>}
      {adding && <Dialog title='Add a shop' tall onClose={() => setAdding(false)}>
        <form onSubmit={e => { e.preventDefault(); if (text.trim()) add.mutate(text) }} className='space-y-4'><div><label htmlFor='add-shop' className='mb-1.5 block text-sm font-semibold'>Shop, restaurant or hotel</label><MerchantInput id='add-shop' autoFocus value={text} onChange={setText} onPick={m => { setText(m); add.mutate(m) }} /></div><Button type='submit' className='w-full' disabled={!text.trim()} loading={add.isLoading}>Add shop</Button></form>
        {ideas.length > 0 && <div className='mt-7'><h3 className='mb-3 text-sm font-bold'>Popular shops</h3>{Ideas}</div>}
      </Dialog>}
    </SectionClean>
  )
}

export default function Dashboard() {
  const open = useOpenOffer(), nav = useNavigate(), { bank } = useCatalog(), { data: cards = [] } = useCards()
  const { data: h, isLoading, isError, error, refetch } = useQuery(['home'], offers.home)
  useEffect(() => { document.title = 'Today | Price Monitor' }, [])
  useEffect(() => { if (h?.cardCount === 0 && !sessionStorage.getItem('pm_skip')) nav('/welcome', { replace: true }) }, [h?.cardCount])
  return (
    <>
      <section className='on-night bg-night text-white'>
        <div className='mx-auto flex max-w-[1240px] gap-12 px-4 pb-8 pt-7 sm:px-6 sm:pb-10 sm:pt-12'>
          <div className='min-w-0 flex-1'>
            <p className='text-sm font-semibold text-white/75'>{h ? longDay(h.today) : '\u00a0'}</p>
            <h1 className='display mb-6 mt-1.5 text-[36px] sm:mb-8 sm:text-[56px]'>Where are you paying?</h1>
            <AskForm id='home-shop' night />
            <div className='mt-7'>{h && h.cardCount > 0 ? <Stats h={h} /> : <div className='h-[70px]' />}</div>
          </div>
          {cards.length > 0 && <Stack cards={cards} />}
        </div>
      </section>
      <div className='mx-auto max-w-[1240px] space-y-12 px-4 py-8 sm:px-6 sm:py-12'>
        {isLoading && <Skeleton rows={3} className='h-40' />}
        {isError && <ErrorState error={error} retry={refetch} />}
        {h?.cardCount === 0 && <div className='panel flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:p-8'><div className='flex-1'><h2 className='text-xl font-extrabold tracking-tight'>Add the cards you carry</h2><p className='mt-1.5 max-w-prose text-[15px] text-muted'>We will show which of {h.totalOffers.toLocaleString('en-US')} live offers you can use. We never ask for a card number.</p></div><Button to='/welcome'>Add my cards</Button></div>}
        {h && h.cardCount > 0 && <>
          <MyShops rows={h.shops} />
          {h.onlyToday.length > 0 && <SectionClean title='Not every day, but today' description='These run on certain days only.'><div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>{h.onlyToday.map(o => <OfferCard key={o._id} offer={o} allMine />)}</div></SectionClean>}
          <SectionClean title='Biggest offers you can use today' actions={<SeeAll to='/offers?mine=1&today=1' />}>
            {h.picks.length ? <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>{h.picks.map(o => <OfferCard key={o._id} offer={o} allMine />)}</div> : <p className='panel p-5 text-[15px] text-muted'>We found no offers for your cards today. Some banks cannot be read automatically; your wallet says which.</p>}
          </SectionClean>
          <div className='grid gap-12 lg:grid-cols-2 lg:gap-8'>
            <SectionClean title='Ending soon' actions={<SeeAll to='/offers?mine=1&sort=ending' />}>
              <ul className='panel divide-y divide-line overflow-hidden'>
                {h.ending.map(o => <li key={o._id}><button type='button' onClick={() => open(o._id)} className='flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sunk/60'><ShopLogo src={o.logo} name={o.merchant} className='h-11 w-11 !text-sm' /><span className='min-w-0 flex-1'><span className='block truncate font-bold'>{o.merchant}</span><span className='block truncate text-sm text-muted'>{dealLabel(o).text}, {bank(o.bankId)?.short}</span></span><EndsBadge days={o.daysLeft} /></button></li>)}
                {!h.ending.length && <li className='px-4 py-5 text-[15px] text-muted'>Nothing ends this week.</li>}
              </ul>
            </SectionClean>
            <SectionClean title='Your reminders' actions={<SeeAll to='/reminders' />}>
              <ul className='panel divide-y divide-line overflow-hidden'>
                {h.reminders.map(r => <li key={r._id}><button type='button' onClick={() => open(r.offerId._id)} className='flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-sunk/60'><BellRing className='h-5 w-5 shrink-0 text-accent' aria-hidden /><span className='min-w-0 flex-1'><span className='block truncate font-bold'>{r.offerId.merchant}</span><span className='block truncate text-sm text-muted'>{r.offerId.title}</span></span><span className='shrink-0 text-sm font-bold'>{whenLabel(r.onDate)}</span></button></li>)}
                {!h.reminders.length && <li className='px-4 py-5 text-[15px] text-muted'>Open any offer and choose a day. We will remind you.</li>}
              </ul>
            </SectionClean>
          </div>
        </>}
      </div>
    </>
  )
}
