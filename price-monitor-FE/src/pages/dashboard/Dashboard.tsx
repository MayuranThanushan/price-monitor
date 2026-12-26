import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BellRing, CreditCard } from 'lucide-react'
import { offers } from '../../api'
import { useAuthStore } from '../../context/AuthStore'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'
import StatCard from '../../components/dashboard/StatCard'
import OfferCard, { EndsBadge, useOpenOffer } from '../../components/offers/OfferCard'
import MerchantInput from '../../components/offers/MerchantInput'
import Button from '../../components/ui/Button'
import { BankMark } from '../../components/ui/Bits'
import { useCatalog } from '../../hooks/useData'
import { longDay, whenLabel } from '../../utils/format'

function QuickCompare() {
  const nav = useNavigate(), [merchant, setMerchant] = useState(''), [amount, setAmount] = useState('')
  const go = (m = merchant) => { if (m.trim()) nav(`/compare?${new URLSearchParams({ merchant: m.trim(), ...(amount ? { amount } : {}) })}`) }
  return (
    <form onSubmit={e => { e.preventDefault(); go() }} className='mb-8 rounded-lg bg-brandBlack p-5 text-white sm:p-6'>
      <h2 className='text-lg font-semibold'>Which card should I use?</h2>
      <div className='mt-4 grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end'>
        <div><label htmlFor='qc-shop' className='mb-1.5 block text-sm text-white/90'>Shop</label><MerchantInput id='qc-shop' value={merchant} onChange={setMerchant} onPick={setMerchant} /></div>
        <label className='block'><span className='mb-1.5 block text-sm text-white/90'>Bill (Rs.)</span><input className='field' inputMode='numeric' value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} placeholder='Optional' /></label>
        <Button type='submit' disabled={!merchant.trim()}>Find best card</Button>
      </div>
    </form>
  )
}

export default function Dashboard() {
  const { user } = useAuthStore(), { bank } = useCatalog(), open = useOpenOffer()
  const { data: h, isLoading, isError, error, refetch } = useQuery(['home'], offers.home)
  return (
    <PageContainer title={user?.name ? `Hello, ${user.name.split(' ')[0]}` : 'Home'} description={h && longDay(h.today)}>
      {isLoading && <Skeleton rows={4} />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {h && h.cardCount === 0 && (
        <div className='panel flex flex-col items-start gap-6 p-6 sm:flex-row sm:items-center sm:p-8'>
          <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brandGreen/10 text-brandGreen-text'><CreditCard className='h-7 w-7' aria-hidden /></div>
          <div className='flex-1'><h2 className='text-lg font-semibold'>Add the cards you carry</h2><p className='mt-1 max-w-prose text-sm text-gray-600'>Pick the bank and card type, and we will show which of {h.totalOffers.toLocaleString('en-US')} live offers you can use. We never ask for your card number.</p></div>
          <Button to='/cards'>Add a card</Button>
        </div>
      )}
      {h && h.cardCount > 0 && <>
        <QuickCompare />
        <div className='mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'>
          <StatCard label='For your cards' value={h.myOffers} to='/offers?mine=1' />
          <StatCard label='New this week' value={h.newCount} to='/offers?mine=1&sort=new' />
          <StatCard label='Ending in 7 days' value={h.endingCount} to='/offers?mine=1&sort=ending' />
          <StatCard label='Your cards' value={h.cardCount} to='/cards' />
        </div>
        <div className='grid gap-8 xl:grid-cols-3'>
          <div className='space-y-8 xl:col-span-2'>
            {h.onlyToday.length > 0 && <SectionClean title='Only on certain days, including today'><div className='grid gap-4 md:grid-cols-2'>{h.onlyToday.map(o => <OfferCard key={o._id} offer={o} />)}</div></SectionClean>}
            <SectionClean title='Best offers you can use today' actions={<Link to='/offers?mine=1&today=1' className='flex min-h-[38px] items-center gap-1 text-sm'>See all<ArrowRight className='h-4 w-4' aria-hidden /></Link>}>
              {h.picks.length ? <div className='grid gap-4 md:grid-cols-2'>{h.picks.map(o => <OfferCard key={o._id} offer={o} />)}</div> : <p className='panel p-5 text-sm text-gray-600'>We found no offers for your cards today. Some banks cannot be read automatically; see My cards for details.</p>}
            </SectionClean>
          </div>
          <div className='space-y-8'>
            <SectionClean title='Ending soon'>
              <ul className='panel divide-y divide-gray-100'>
                {h.ending.map(o => <li key={o._id}><button type='button' onClick={() => open(o._id)} className='flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50'><span className='min-w-0 flex-1'><span className='block truncate text-sm font-semibold'>{o.merchant}</span><span className='block truncate text-xs text-gray-600'>{o.title}</span><BankMark bank={bank(o.bankId)} name={o.bank} /></span><EndsBadge days={o.daysLeft} /></button></li>)}
                {!h.ending.length && <li className='px-4 py-5 text-sm text-gray-600'>Nothing is ending this week.</li>}
              </ul>
            </SectionClean>
            <SectionClean title='Your reminders' actions={<Link to='/reminders' className='text-sm'>See all</Link>}>
              <ul className='panel divide-y divide-gray-100'>
                {h.reminders.map(r => <li key={r._id}><button type='button' onClick={() => open(r.offerId._id)} className='flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50'><BellRing className='h-4 w-4 shrink-0 text-brandGreen-text' aria-hidden /><span className='min-w-0 flex-1 truncate text-sm font-semibold'>{r.offerId.merchant}</span><span className='text-xs text-gray-600'>{whenLabel(r.onDate)}</span></button></li>)}
                {!h.reminders.length && <li className='px-4 py-5 text-sm text-gray-600'>Open any offer to set a reminder.</li>}
              </ul>
            </SectionClean>
          </div>
        </div>
      </>}
    </PageContainer>
  )
}
