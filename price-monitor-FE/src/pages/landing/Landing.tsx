import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { visitor, type CardInput } from '../../api'
import { errorText } from '../../api/axiosClient'
import Logo from '../../components/ui/Logo'
import Button from '../../components/ui/Button'
import { CardVisual, ShopLogo } from '../../components/ui/Bits'
import MerchantInput from '../../components/offers/MerchantInput'
import CardPicker, { keepCards, keptCards } from '../../components/offers/CardPicker'
import { Answer, DayStrip } from '../../components/offers/Answer'

// The front page is the product: visitors get a real answer before they give an email.
export default function Landing() {
  const { data: s } = useQuery(['public'], visitor.summary, { staleTime: 300000 })
  const [cards, setCards] = useState<CardInput[]>(keptCards), [shop, setShop] = useState(''), [amount, setAmount] = useState(''), out = useRef<HTMLDivElement>(null)
  const ask = useMutation((v: { merchant: string; date?: string }) => visitor.compare({ merchant: v.merchant, amount: amount || undefined, date: v.date || 'auto', cards }))
  const r = ask.data, bank = (id: string) => s?.banks.find(b => b.id === id), live = s?.banks.filter(b => b.offers) || []
  useEffect(() => { document.title = 'Price Monitor | The best card for every bill' }, [])
  useEffect(() => { keepCards(cards); ask.reset() }, [cards])
  useEffect(() => { if (r) out.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }) }, [r])
  const go = (merchant = shop) => { if (merchant.trim() && cards.length) ask.mutate({ merchant }) }
  return (
    <div className='min-h-dvh'>
      <header className='on-night bg-night text-white'>
        <div className='mx-auto flex h-[68px] max-w-[1240px] items-center justify-between px-4 sm:px-6'><Logo /><div className='flex items-center gap-2'><Link to='/login' className='flex min-h-[44px] items-center whitespace-nowrap px-3 text-sm font-bold hover:underline'>Sign in</Link><Button to='/register' size='sm' className='!bg-white !text-night'><span className='sm:hidden'>Join</span><span className='hidden sm:inline'>Create account</span></Button></div></div>
      </header>
      <main>
        <section className='on-night overflow-hidden bg-night text-white'>
          <div className='mx-auto grid max-w-[1240px] items-center gap-10 px-4 pb-36 pt-8 sm:px-6 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pb-44'>
            <div>
              <h1 className='display text-[44px] sm:text-[68px] lg:text-[78px]'>Know which card to pay with.</h1>
              <p className='mt-5 max-w-[46ch] text-lg text-white/85'>{s ? `${s.offers.toLocaleString('en-US')} live offers from ${live.length} Sri Lankan banks` : 'Live offers from Sri Lankan banks'}, checked against the cards you carry. Get one answer: the card, the saving and the best day.</p>
            </div>
            <div aria-hidden className='relative hidden h-[330px] lg:block'>{live.slice(0, 5).map((b, i) => <span key={b.id} className='animate-rise absolute left-6 w-[380px]' style={{ top: i * 52, rotate: `${(2 - i) * 2.2}deg`, animationDelay: `${i * 60}ms`, animationFillMode: 'backwards' }}><CardVisual bank={b} card={{ type: b.types[0], network: b.networks[0], tier: '', nickname: '' }} className='shadow-[0_-12px_36px_-8px_rgba(0,0,0,.75)]' /></span>)}</div>
          </div>
        </section>
        <div className='relative mx-auto -mt-28 max-w-[1240px] px-4 sm:px-6'>
          <section aria-labelledby='try' className='panel p-5 shadow-xl sm:p-8'>
            <h2 id='try' className='text-2xl font-extrabold tracking-tight sm:text-3xl'>Try it with your own cards</h2>
            <p className='mt-1 text-[15px] text-muted'>No account and no card numbers. Just tap the banks you have a card from.</p>
            <div className='mt-6 grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12'>
              <div>{s ? <CardPicker banks={live} value={cards} onChange={setCards} /> : <div className='h-40 animate-pulse rounded-tile bg-sunk' />}</div>
              <form className='space-y-4' onSubmit={e => { e.preventDefault(); go() }}>
                <div><label htmlFor='try-shop' className='mb-1.5 block text-sm font-semibold'>Where are you paying?</label><MerchantInput id='try-shop' big search={visitor.merchants} value={shop} onChange={setShop} onPick={m => { setShop(m); go(m) }} /></div>
                <div className='flex flex-wrap gap-2'>{s?.shops.slice(0, 5).map(m => <button key={m.key} type='button' className='chip !pl-1.5' onClick={() => { setShop(m.name); go(m.name) }}><ShopLogo src={m.logo} name={m.name} className='!h-8 !w-8 !rounded-full !text-xs' />{m.name}</button>)}</div>
                <label className='block'><span className='mb-1.5 block text-sm font-semibold'>Bill in Rs.</span><input className='field' inputMode='numeric' placeholder='Optional' value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} /></label>
                <Button type='submit' size='lg' className='w-full' disabled={!shop.trim() || !cards.length} loading={ask.isLoading}>{cards.length ? 'Find my card' : 'Tap a bank first'}</Button>
                {ask.isError && <p role='alert' className='text-sm font-semibold text-bad'>{errorText(ask.error)}</p>}
              </form>
            </div>
          </section>
          <div ref={out} aria-live='polite' className='scroll-mt-6 pt-6'>
            {r && (r.best ? <div className='space-y-6'>
              <Answer r={r} cards={r.cards} bank={bank}><Button to='/register' className='!bg-leaf !text-night'>Keep these cards and get reminders</Button></Answer>
              <section className='panel p-4 sm:p-6'><h3 className='mb-3 text-lg font-extrabold tracking-tight'>The next two weeks at {r.merchant}</h3><DayStrip r={r} cards={r.cards} bank={bank} picked={r.best.bestDate} onPick={date => ask.mutate({ merchant: r.merchant, date })} /></section>
            </div> : <div className='panel p-6'><p className='text-xl font-extrabold tracking-tight'>{r.offerCount ? `Your cards have no offer at ${r.merchant} right now` : `No bank has an offer at ${r.merchant} right now`}</p><p className='mt-1.5 text-[15px] text-muted'>{r.otherBanks.length ? `${[...new Set(r.otherBanks.map(o => o.bank))].join(', ')} cards do.` : 'Try another shop from the list.'}</p></div>)}
          </div>
        </div>
        <section className='mx-auto grid max-w-[1240px] gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-20'>
          <h2 className='display text-[34px] sm:text-[48px]'>With an account, it keeps watch for you</h2>
          <dl className='divide-y divide-line border-y border-line'>{([['Your shops, every morning', 'Follow the places you go to most and see the best card at each one, plus a better day if one is coming.'], ['Reminders on the right day', 'By phone notification or email. SMS and WhatsApp work too when the site owner has set them up.'], ['New offers for your cards', 'A note when a bank adds an offer at a shop you follow, and a summary by email if you want one.'], ['Works without signal', 'Install it on your phone. Your last answers stay there for shops with no reception.']]).map(([t, d]) => <div key={t} className='grid gap-1 py-5 sm:grid-cols-[220px_1fr] sm:gap-6'><dt className='font-extrabold'>{t}</dt><dd className='text-[15px] text-muted'>{d}</dd></div>)}</dl>
        </section>
        <section className='border-t border-line bg-surface'><div className='mx-auto max-w-[1240px] px-4 py-14 sm:px-6'>
          <h2 className='text-2xl font-extrabold tracking-tight'>Banks and live offers</h2>
          <ul className='mt-6 grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-4'>{s?.banks.map(b => <li key={b.id} className='flex items-center gap-3 border-b border-line py-3 text-sm'><span aria-hidden className='h-5 w-8 shrink-0 rounded-[4px] ring-1 ring-black/10' style={{ background: b.color }} /><span className='min-w-0 flex-1 font-semibold'>{b.short}</span><span className='text-muted'>{b.offers ? b.offers.toLocaleString('en-US') : 'Not yet'}</span></li>)}</ul>
          <p className='mt-6 max-w-[70ch] text-sm text-muted'>Offers are read from each bank's public website and may change. Check the terms with your bank before you pay. This site is not run by any bank, and shop names and logos belong to their owners.</p>
        </div></section>
      </main>
    </div>
  )
}
