import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, PiggyBank, Scale } from 'lucide-react'
import type { Offer } from '../../types'
import { offers, savings } from '../../api'
import { useAction, useCards, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import MerchantInput from '../../components/offers/MerchantInput'
import { useOpenOffer } from '../../components/offers/OfferCard'
import Button from '../../components/ui/Button'
import { BankMark, CardVisual, Chip, Field } from '../../components/ui/Bits'
import { cardName, dealLabel, rs, today, validity, whenLabel } from '../../utils/format'

function Saving({ o, amount }: { o: Offer; amount: number | null }) {
  if (amount && o.saving != null) return <><div className='whitespace-nowrap font-bold text-brandGreen-text sm:text-lg'>{o.approximate && <span className='block text-xs font-semibold sm:inline sm:text-lg'>up to </span>}{rs(o.saving)}</div>{o.note && <div className='text-xs text-gray-600'>{o.note}</div>}</>
  return <div className='font-bold text-brandGreen-text'>{dealLabel(o).text}</div>
}

export default function Compare() {
  const [params, setParams] = useSearchParams(), { bank } = useCatalog(), { data: cards = [] } = useCards(), open = useOpenOffer()
  const p = { merchant: params.get('merchant') || '', amount: params.get('amount') || '', date: params.get('date') || '' }
  const [shop, setShop] = useState(p.merchant), [amount, setAmount] = useState(p.amount), [date, setDate] = useState(p.date)
  useEffect(() => { setShop(p.merchant); setAmount(p.amount); setDate(p.date) }, [p.merchant, p.amount, p.date])
  const go = (merchant = shop, d = date) => { if (merchant.trim()) setParams({ merchant: merchant.trim(), ...(amount ? { amount } : {}), ...(d ? { date: d } : {}) }) }
  const { data: r, isFetching, isError, error, refetch } = useQuery(['compare', p], () => offers.compare({ merchant: p.merchant, amount: p.amount || undefined, date: p.date || undefined }), { enabled: !!p.merchant })
  const { data: popular = [] } = useQuery(['merchants', ''], () => offers.merchants(''))
  const log = useAction(savings.create, { done: 'Added to your savings', refresh: ['savings'] })
  const cardOf = (id: string) => cards.find(c => c._id === id)
  const best = r?.best, bestCard = best && cardOf((best.cards.find(c => c.certainty === 'yes') || best.cards[0])?.id)
  return (
    <PageContainer title='Best card' description='Compare every card you carry for one shop.'>
      <form className='panel grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-[1fr_170px_190px_auto] lg:items-end' onSubmit={e => { e.preventDefault(); go() }}>
        <div><label htmlFor='cmp-shop' className='mb-1.5 block text-sm font-medium'>Shop</label><MerchantInput id='cmp-shop' value={shop} onChange={setShop} onPick={m => { setShop(m); go(m) }} /></div>
        <Field label='Bill (Rs.)'><input className='field' inputMode='numeric' placeholder='Optional' value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label='Day'><input type='date' className='field' min={today()} value={date} onChange={e => setDate(e.target.value)} /></Field>
        <Button type='submit' disabled={!shop.trim()} loading={isFetching}>Compare</Button>
      </form>

      {!p.merchant && <SectionClean className='mt-8' title='Offered by the most banks'><div className='flex flex-wrap gap-2'>{popular.map(m => <Chip key={m.key} onClick={() => go(m.name)}>{m.name}</Chip>)}</div></SectionClean>}
      <div className='mt-8 space-y-8'>
        {isError && <ErrorState error={error} retry={refetch} />}
        {isFetching && !r && <Skeleton rows={3} />}
        {r && !cards.length && <EmptyState icon={<Scale className='h-6 w-6' />} title='Add your cards first' action={<Button to='/cards'>Add a card</Button>}>Then we can say which one saves you most at {r.merchant}.</EmptyState>}
        {r && cards.length > 0 && !best && <EmptyState icon={<Scale className='h-6 w-6' />} title={`None of your cards has an offer at ${r.merchant}${r.date ? ' that day' : ''}`}>{r.offerCount ? 'Other banks do; see below.' : 'Check the spelling, or pick a shop from the list.'}</EmptyState>}

        {r && best && bestCard && <section className='panel overflow-hidden border-brandGreen'>
          <div className='grid gap-6 p-5 sm:p-6 md:grid-cols-[260px_1fr]'>
            <div className='hidden md:block'><CardVisual card={bestCard} bank={bank(bestCard.bankId)} /></div>
            <div className='flex flex-col'>
              <h2 className='text-xl font-bold'>Use your {cardName(bestCard, bank(bestCard.bankId)?.short)}</h2>
              <p className='mt-1 text-sm text-gray-700'>{best.title}</p>
              <div className='mt-4 flex flex-wrap gap-x-10 gap-y-3'>
                <div><div className='text-xs text-gray-600'>{r.amount && best.saving != null ? 'You save' : 'Offer'}</div><Saving o={best} amount={r.amount} /></div>
                <div><div className='text-xs text-gray-600'>Best day</div><div className='flex items-center gap-1.5 text-lg font-bold'><CalendarCheck className='h-5 w-5 text-brandGreen-text' aria-hidden />{whenLabel(best.bestDate!)}</div><div className='text-xs text-gray-600'>{validity(best)}</div></div>
              </div>
              {r.bestToday && !best.usableToday && <p className='mt-4 rounded-md bg-gray-100 px-3 py-2 text-sm'>Buying today? {cardName(cardOf(r.bestToday.cards[0].id)!, bank(r.bestToday.bankId)?.short)} gives {r.amount && r.bestToday.saving != null ? rs(r.bestToday.saving) : dealLabel(r.bestToday).text}.</p>}
              <div className='mt-auto flex flex-wrap gap-2 pt-5'>
                <Button size='sm' onClick={() => open(best._id)}>Details and reminder</Button>
                {!!r.amount && !!best.saving && best.usableToday && <Button size='sm' variant='outline' loading={log.isLoading} leftIcon={<PiggyBank className='h-4 w-4' />} onClick={() => log.mutate({ date: today(), merchant: r.merchant, spent: r.amount!, saved: best.saving!, cardLabel: cardName(bestCard, bank(bestCard.bankId)?.short) })}>I used this, log it</Button>}
              </div>
            </div>
          </div>
        </section>}

        {r && cards.length > 0 && r.offerCount > 0 && <SectionClean title='All your cards'>
          <div className='panel overflow-x-auto'><table className='w-full text-left text-sm'>
            <thead className='border-b border-gray-200 text-xs text-gray-600'><tr><th scope='col' className='px-2 py-3 sm:px-4 font-semibold'>Card</th><th scope='col' className='px-2 py-3 sm:px-4 font-semibold'>{r.amount ? 'You save' : 'Offer'}</th><th scope='col' className='px-2 py-3 sm:px-4 font-semibold'>Best day</th><th className='hidden px-2 py-3 sm:px-4 font-semibold sm:table-cell' scope='col'>Ends</th><th scope='col'><span className='sr-only'>Open</span></th></tr></thead>
            <tbody className='divide-y divide-gray-100'>{r.perCard.map(({ cardId, best: b }) => { const c = cardOf(cardId); return c && <tr key={cardId}>
              <td className='px-2 py-3 sm:px-4'><div className='font-semibold'>{cardName(c, bank(c.bankId)?.short)}</div>{b?.cards.find(x => x.id === cardId)?.certainty === 'check' && <div className='text-xs text-amber-800'>Check your card level</div>}</td>
              {b ? <><td className='px-2 py-3 sm:px-4'><Saving o={b} amount={r.amount} /></td><td className='px-2 py-3 sm:px-4'>{whenLabel(b.bestDate!)}</td><td className='hidden px-2 py-3 sm:px-4 sm:table-cell'>{b.validTo ? whenLabel(b.validTo) : 'Not stated'}</td><td className='pr-2 text-right'><Button variant='outline' size='sm' aria-label={`Open the ${b.bank} offer`} onClick={() => open(b._id)}>View</Button></td></> : <td colSpan={4} className='px-2 py-3 sm:px-4 text-gray-600'>{bank(c.bankId)?.automatic === false ? 'This bank cannot be read automatically' : 'No offer here'}</td>}
            </tr> })}</tbody></table></div>
        </SectionClean>}

        {r && r.otherBanks.length > 0 && <SectionClean title="From banks you don't have"><ul className='panel divide-y divide-gray-100'>{r.otherBanks.map(o => <li key={o._id}><button type='button' onClick={() => open(o._id)} className='flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-gray-50'><span className='min-w-0'><BankMark bank={bank(o.bankId)} name={o.bank} /><span className='block truncate text-sm'>{o.title}</span></span><span className='shrink-0 text-right'><Saving o={{ ...o, note: null }} amount={r.amount} /></span></button></li>)}</ul></SectionClean>}
      </div>
    </PageContainer>
  )
}
