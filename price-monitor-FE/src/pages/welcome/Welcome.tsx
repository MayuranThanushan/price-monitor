import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, Plus } from 'lucide-react'
import { cards as cardApi, offers, shops, type CardInput } from '../../api'
import { useAction, useCards, useCatalog } from '../../hooks/useData'
import { enablePush, pushSupported } from '../../utils/device'
import CardPicker, { keepCards, keptCards } from '../../components/offers/CardPicker'
import Button from '../../components/ui/Button'
import { ShopLogo } from '../../components/ui/Bits'
import { ErrorState } from '../../components/ui/StateBlock'

const REFRESH = ['cards', 'home', 'offers', 'compare', 'calendar', 'offer']
export default function Welcome() {
  const nav = useNavigate(), { banks, isError, error, refetch } = useCatalog(), { data: have } = useCards()
  const [step, setStep] = useState<'cards' | 'shops' | 'notify'>('cards'), [picked, setPicked] = useState<CardInput[]>(keptCards), [mine, setMine] = useState<string[]>([]), head = useRef<HTMLHeadingElement>(null)
  const { data: popular = [] } = useQuery(['merchants', 'mine', ''], () => offers.merchants(''))
  useEffect(() => { document.title = 'Set up | Price Monitor'; head.current?.focus() }, [step])
  const finish = () => nav('/dashboard')
  const addCards = useAction(async (list: CardInput[]) => { for (const c of [...list]) { await cardApi.create(c); setPicked(p => { const rest = p.slice(1); keepCards(rest); return rest }) } }, { refresh: REFRESH, after: () => setStep('shops') })
  const addShops = useAction(async (names: string[]) => { for (const n of names) await shops.add(n) }, { refresh: ['home', 'compare'], after: () => (pushSupported() ? setStep('notify') : finish()) })
  const notify = useAction((_: void) => enablePush(), { done: 'Notifications are on', refresh: ['me', 'notifications'], after: finish })
  const skip = () => { sessionStorage.setItem('pm_skip', '1'); finish() }
  const title = 'display text-[34px] focus:outline-none sm:text-[52px]', intro = 'mt-3 max-w-[56ch] text-base text-muted'
  const bar = (next: React.ReactNode, back: React.ReactNode) => <div className='sticky bottom-[calc(68px+env(safe-area-inset-bottom))] -mx-4 mt-10 z-10 flex items-center justify-between gap-3 border-t border-line bg-page px-4 py-4 sm:-mx-6 sm:px-6 md:bottom-0'>{back}{next}</div>
  return (
    <div className='mx-auto max-w-[900px] px-4 pt-8 sm:px-6 sm:pt-14'>
      {isError && <ErrorState error={error} retry={refetch} />}
      {step === 'cards' && <>
        <h1 ref={head} tabIndex={-1} className={title}>Which cards do you carry?</h1>
        <p className={intro}>Tap each bank, then check credit or debit and the logo on the card. We never ask for a number.</p>
        {!!have?.length && <p className='mt-3 text-sm font-semibold text-accent'>You already have {have.length} card{have.length === 1 ? '' : 's'} in your wallet.</p>}
        <div className='mt-8'><CardPicker banks={banks} value={picked} onChange={v => { setPicked(v); keepCards(v) }} max={10} /></div>
        {picked.some(c => banks.find(b => b.id === c.bankId)?.offers === 0) && <p className='mt-4 rounded-tile bg-warnsoft px-4 py-3 text-sm font-medium text-warn'>We cannot read offers from {[...new Set(picked.map(c => banks.find(b => b.id === c.bankId)).filter(b => b && !b.offers).map(b => b!.short))].join(', ')} yet. The card is kept for when we can.</p>}
        {bar(<Button size='lg' disabled={!picked.length} loading={addCards.isLoading} onClick={() => addCards.mutate(picked)}>{picked.length > 1 ? `Add ${picked.length} cards` : 'Add card'}</Button>, <button type='button' onClick={skip} className='link min-h-[44px] text-sm'>Not now</button>)}
      </>}
      {step === 'shops' && <>
        <h1 ref={head} tabIndex={-1} className={title}>Where do you go most?</h1>
        <p className={intro}>Your best card at each of these shows up first, every day. You can add any other shop later.</p>
        <ul className='mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3'>{popular.slice(0, 12).map(m => { const on = mine.includes(m.name); return <li key={m.key}><button type='button' aria-pressed={on} disabled={!on && mine.length >= 12} onClick={() => setMine(on ? mine.filter(x => x !== m.name) : [...mine, m.name])} className={`flex w-full items-center gap-3 rounded-panel border-2 bg-surface p-3 text-left ${on ? 'border-accent' : 'border-line hover:border-ink/40'}`}><ShopLogo src={m.logo} name={m.name} className='h-12 w-12' /><span className='line-clamp-2 min-w-0 flex-1 text-sm font-bold'>{m.name}</span>{on ? <Check className='h-5 w-5 shrink-0 text-accent' aria-hidden /> : <Plus className='h-5 w-5 shrink-0 text-muted' aria-hidden />}</button></li> })}</ul>
        {bar(<Button size='lg' loading={addShops.isLoading} onClick={() => addShops.mutate(mine)}>{mine.length ? 'Follow these' : 'Continue'}</Button>, <span className='text-sm font-semibold text-muted'>{mine.length} chosen</span>)}
      </>}
      {step === 'notify' && <>
        <h1 ref={head} tabIndex={-1} className={title}>Want a tap on the shoulder?</h1>
        <p className={intro}>Get a free notification on this device when a reminder is due, or when one of your shops gets a new offer for your cards.</p>
        {bar(<Button size='lg' loading={notify.isLoading} onClick={() => notify.mutate()}>Turn on notifications</Button>, <button type='button' onClick={finish} className='link min-h-[44px] text-sm'>Not now</button>)}
      </>}
    </div>
  )
}
