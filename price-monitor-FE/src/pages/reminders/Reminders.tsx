import { useQuery } from '@tanstack/react-query'
import { BellRing, Trash2 } from 'lucide-react'
import type { Reminder } from '../../types'
import { reminders } from '../../api'
import { useAction, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import Button from '../../components/ui/Button'
import { BankMark } from '../../components/ui/Bits'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { useOpenOffer } from '../../components/offers/OfferCard'
import { CHANNEL, whenLabel } from '../../utils/format'

const at = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

function outcome(r: Reminder) {
  if (r.status === 'pending' || r.status === 'sending') return `Sends ${at(r.sendAt)} by ${r.channels.map(c => CHANNEL[c]).join(' and ')}`
  if (r.status === 'missed') return 'Not sent: the day had already passed'
  const ok = r.results.filter(x => x.ok).map(x => CHANNEL[x.channel]), bad = r.results.filter(x => !x.ok)
  return [ok.length ? `Sent by ${ok.join(' and ')}` : '', ...bad.map(x => `${CHANNEL[x.channel]} failed: ${x.error}`)].filter(Boolean).join('. ')
}

export default function RemindersPage() {
  const { data, isLoading, isError, error, refetch } = useQuery(['reminders'], reminders.list), { bank } = useCatalog(), open = useOpenOffer()
  const remove = useAction((id: string) => reminders.remove(id), { done: 'Reminder deleted', refresh: ['reminders', 'home', 'calendar', 'offer'] })
  const next = (data || []).filter(r => r.status === 'pending' || r.status === 'sending').reverse(), past = (data || []).filter(r => !next.includes(r))
  const list = (rows: Reminder[]) => <ul className='panel divide-y divide-gray-100'>{rows.map(r => (
    <li key={r._id} className='flex items-center gap-3 p-4'>
      <div className='w-24 shrink-0 text-sm font-bold'>{whenLabel(r.onDate)}</div>
      <button type='button' onClick={() => open(r.offerId._id)} className='min-w-0 flex-1 text-left'><span className='block truncate font-semibold hover:text-brandGreen-text'>{r.offerId.merchant}</span><span className='block truncate text-sm text-gray-600'>{r.offerId.title}</span><BankMark bank={bank(r.offerId.bankId)} name={r.offerId.bank} /><span className={`block text-xs ${r.status === 'failed' || r.status === 'missed' ? 'text-red-700' : 'text-gray-600'}`}>{outcome(r)}</span></button>
      <Button variant='icon' aria-label={`Delete reminder for ${r.offerId.merchant}`} onClick={() => remove.mutate(r._id)}><Trash2 className='h-4 w-4' /></Button>
    </li>))}</ul>
  return (
    <PageContainer title='Reminders' actions={<Button variant='outline' size='sm' to='/settings'>Reminder settings</Button>}>
      {isLoading && <Skeleton />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {data && !data.length && <EmptyState icon={<BellRing className='h-6 w-6' />} title='No reminders yet' action={<Button to='/offers?mine=1'>Browse my offers</Button>}>Open an offer and choose the day you plan to use it.</EmptyState>}
      {next.length > 0 && <SectionClean title='Coming up'>{list(next)}</SectionClean>}
      {past.length > 0 && <SectionClean title='Past' className='mt-8'>{list(past)}</SectionClean>}
    </PageContainer>
  )
}
