import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BellRing, Check, ChevronRight, PiggyBank, Plus } from 'lucide-react'
import { offers, savings, shops } from '../../api'
import { useAction, useCards, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import MerchantInput from '../../components/offers/MerchantInput'
import { useOpenOffer } from '../../components/offers/OfferCard'
import { Answer, DayStrip, cardFor, gain } from '../../components/offers/Answer'
import Button from '../../components/ui/Button'
import { BankMark, Field, Segmented, ShopLogo } from '../../components/ui/Bits'
import { cardName, longDay, today, whenLabel } from '../../utils/format'

// The address keeps the question: no date means "paying now", any means "I can wait".
export default function Compare() {
  const [params, setParams] = useSearchParams(), { bank } = useCatalog(), { data: cards = [], isSuccess: cardsReady } = useCards(), open = useOpenOffer()
  const p = { merchant: params.get('merchant') || '', amount: params.get('amount') || '', date: params.get('date') || '' }
  const [shop, setShop] = useState(p.merchant), [amount, setAmount] = useState(p.amount)
  useEffect(() => { setShop(p.merchant); setAmount(p.amount) }, [p.merchant, p.amount])
  const go = (x: Partial<typeof p>) => { const n = { merchant: shop, amount, date: p.date, ...x }; if (n.merchant.trim()) setParams(Object.fromEntries(Object.entries({ ...n, merchant: n.merchant.trim() }).filter(([, v]) => v))) }
  const { data: r, isFetching, isError, error, refetch } = useQuery(['compare', p], () => offers.compare({ merchant: p.merchant, amount: p.amount || undefined, date: p.date === 'any' ? undefined : p.date || 'auto' }), { enabled: !!p.merchant, keepPreviousData: true })
  const { data: popular = [] } = useQuery(['merchants', 'mine', ''], () => offers.merchants(''), { enabled: !p.merchant })
  const log = useAction(savings.create, { done: 'Added to your savings', refresh: ['savings', 'home'] })
  const follow = useAction((on: boolean) => on ? shops.add(r!.merchant) : shops.remove(r!.key), { refresh: ['compare', 'home'] })
  const cardOf = (id: string) => cards.find(c => c._id === id), best = r?.best, bestCard = best && cardFor(best, cards)
  const mode = p.date === 'any' ? 'any' : p.date ? 'date' : 'now', picked = best?.bestDate || null
  const rows = r ? [...r.perCard].sort((a, b) => Number(!!b.best) - Number(!!a.best) || Number(!!b.next) - Number(!!a.next)) : []
  return (
    <PageContainer title={p.merchant ? r?.merchant || p.merchant : 'Which card should I use?'}
      description={p.merchant ? undefined : 'Pick a shop and see every card you carry, side by side.'}
      actions={r && r.offerCount > 0 && <Button variant='outline' aria-pressed={r.following} loading={follow.isLoading} leftIcon={r.following ? <Check className='h-4 w-4 text-accent' /> : <Plus className='h-4 w-4' />} onClick={() => follow.mutate(!r.following)}>{r.following ? 'In my shops' : 'Add to my shops'}</Button>}>
      <form className='grid grid-cols-[1fr_120px] items-end gap-3 sm:grid-cols-[1fr_170px_auto]' onSubmit={e => { e.preventDefault(); go({}) }}>
        <div><label htmlFor='cmp-shop' className='mb-1.5 block text-sm font-semibold'>Shop</label><MerchantInput id='cmp-shop' value={shop} onChange={setShop} onPick={m => { setShop(m); go({ merchant: m }) }} /></div>
        <Field label='Bill in Rs.'><input className='field' inputMode='numeric' placeholder='Optional' value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} /></Field>
        <Button type='submit' variant='dark' className={`col-span-2 sm:col-span-1 ${p.merchant && shop === p.merchant && amount === p.amount ? 'max-sm:hidden' : ''}`} loading={isFetching}>{p.merchant ? 'Update' : 'Find my card'}</Button>
      </form>
      {p.merchant && <div className='mt-4 flex flex-wrap items-center gap-3'>
        <Segmented label='When are you paying?' value={mode} options={[['now', 'Paying now'], ['any', 'I can wait'], ...(mode === 'date' ? [['date', whenLabel(p.date)] as ['date', string]] : [])]} onChange={m => { if (m !== 'date') go({ date: m === 'any' ? 'any' : '' }) }} />
        <label className='hidden items-center gap-2 text-sm font-semibold text-muted sm:flex'>or on<input type='date' className='field !min-h-[46px] !w-auto' min={today()} value={mode === 'date' ? p.date : ''} onChange={e => go({ date: e.target.value })} /></label>
      </div>}

      {!p.merchant && popular.length > 0 && <SectionClean className='mt-10' title='Offered by the most banks'><ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>{popular.map(m => <li key={m.key}><button type='button' onClick={() => go({ merchant: m.name })} className='panel flex w-full items-center gap-3 p-3 text-left hover:border-ink/40'><ShopLogo src={m.logo} name={m.name} className='h-12 w-12' /><span className='min-w-0'><span className='line-clamp-2 text-sm font-bold'>{m.name}</span><span className='text-xs text-muted'>{m.banks} bank{m.banks === 1 ? '' : 's'}</span></span></button></li>)}</ul></SectionClean>}

      <div className={`mt-6 space-y-10 ${isFetching && r ? 'opacity-60' : ''}`} aria-busy={isFetching}>
        {isError && <ErrorState error={error} retry={refetch} />}
        {isFetching && !r && <Skeleton rows={2} className='h-56' />}
        {r && p.merchant && cardsReady && !cards.length && <EmptyState title='Add your cards first' action={<Button to='/welcome'>Add my cards</Button>}>Then we can say which one saves you most at {r.merchant}.</EmptyState>}
        {r && p.merchant && cards.length > 0 && !best && <EmptyState title={`None of your cards has an offer at ${r.merchant}${mode === 'date' ? ' that day' : ''}`} action={mode === 'date' ? <Button variant='outline' onClick={() => go({ date: 'any' })}>Look at any day</Button> : undefined}>{r.offerCount ? 'Other banks do. They are listed below.' : 'Check the spelling, or pick a shop from the list as you type.'}</EmptyState>}

        {r && best && bestCard && <Answer r={r} cards={cards} bank={bank}>
          <Button className='!bg-leaf !text-night' leftIcon={<BellRing className='h-4 w-4' />} onClick={() => open(best._id)}>Details and reminder</Button>
          {!!r.amount && !!best.saving && best.usableToday && <Button className='border border-white/30 !bg-transparent' loading={log.isLoading} leftIcon={<PiggyBank className='h-4 w-4' />} onClick={() => log.mutate({ date: today(), merchant: r.merchant, spent: r.amount!, saved: best.saving!, cardLabel: cardName(bestCard, bank(bestCard.bankId)?.short) })}>I used this, log it</Button>}
        </Answer>}

        {r && cards.length > 0 && r.days.some(d => d.best) && <SectionClean title='The next two weeks here' description={r.amount ? `What you save on a ${r.amount.toLocaleString('en-US')} rupee bill, using the best of your cards each day.` : 'The best discount among your cards each day. Tap a day to see it.'}>
          <div className='panel p-3 sm:p-5'><DayStrip r={r} cards={cards} bank={bank} picked={picked} onPick={date => go({ date })} /></div>
        </SectionClean>}

        {r && cards.length > 0 && r.offerCount > 0 && <SectionClean title='All your cards' description={mode === 'any' || !r.date ? undefined : `On ${longDay(r.date)}`}>
          <ol className='panel divide-y divide-line'>{rows.map(({ cardId, best: b, next }) => { const c = cardOf(cardId), o = b || next, k = c && bank(c.bankId); return c && <li key={cardId}>
            <button type='button' disabled={!o} onClick={() => open(o!._id)} className='flex w-full items-center gap-4 px-4 py-3.5 text-left enabled:hover:bg-sunk/60 sm:px-5'>
              <span aria-hidden className='h-8 w-[50px] shrink-0 rounded-[6px] ring-1 ring-black/10' style={{ background: k?.color }} />
              <span className='min-w-0 flex-1'><span className='block font-bold'>{cardName(c, k?.short)}</span>{o && <span className={`block font-extrabold sm:hidden ${b ? '' : 'text-muted'}`}>{gain(o, r.amount)}</span>}<span className='block truncate text-sm text-muted'>{b ? b.title : next ? `Nothing ${r.date === today() ? 'today' : 'that day'}. Next: ${whenLabel(next.bestDate!)}` : k && 'automatic' in k && k.automatic === false ? 'This bank cannot be read automatically' : 'No offer here'}</span>{b?.cards.find(x => x.id === cardId)?.certainty === 'check' && <span className='block text-xs font-semibold text-warn'>Check your card level</span>}</span>
              {o && <><span className={`hidden shrink-0 text-right sm:block text-lg font-extrabold ${b ? '' : 'text-muted'}`}>{gain(o, r.amount)}</span><ChevronRight className='h-5 w-5 shrink-0 text-muted' aria-hidden /></>}
            </button></li> })}</ol>
        </SectionClean>}

        {r && p.merchant && r.otherBanks.length > 0 && <SectionClean title="From banks you don't have"><ul className='panel divide-y divide-line'>{r.otherBanks.map(o => <li key={o._id}><button type='button' onClick={() => open(o._id)} className='flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left hover:bg-sunk/60 sm:px-5'><span className='min-w-0'><BankMark bank={bank(o.bankId)} name={o.bank} /><span className='block truncate text-sm text-muted'>{o.title}</span></span><span className='shrink-0 font-extrabold'>{gain(o, r.amount)}</span></button></li>)}</ul></SectionClean>}
      </div>
    </PageContainer>
  )
}
