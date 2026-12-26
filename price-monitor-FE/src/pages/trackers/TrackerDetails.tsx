import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { trackers } from '../../api'
import { useAction } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import Dialog from '../../components/ui/Dialog'
import Button from '../../components/ui/Button'
import PriceTrendChart from '../../components/charts/PriceTrendChart'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { rs } from '../../utils/format'

export default function TrackerDetails() {
  const id = useParams().id!, nav = useNavigate(), [picked, setPicked] = useState<string | null>(null), [asking, setAsking] = useState(false)
  const t = useQuery(['tracker', id], () => trackers.get(id)), p = useQuery(['products', id], () => trackers.products(id), { enabled: t.isSuccess })
  const products = p.data || [], current = products.find(x => x._id === picked) || products[0]
  const h = useQuery(['history', current?._id], () => trackers.history(current!._id), { enabled: !!current })
  const remove = useAction((_: void) => trackers.remove(id), { done: 'Stopped watching', refresh: ['trackers'], after: () => nav('/trackers') })
  if (t.isError) return <PageContainer title='Prices'><ErrorState error={t.error} retry={t.refetch} /></PageContainer>
  if (!t.data) return <PageContainer title='Prices'><Skeleton /></PageContainer>
  return (
    <PageContainer title={t.data.name} description={t.data.baseUrl} actions={<><Button variant='outline' to={`/trackers/${id}/edit`}>Edit</Button><Button variant='danger' onClick={() => setAsking(true)}>Delete</Button></>}>
      {p.isLoading && <Skeleton />}
      {p.isError && <ErrorState error={p.error} retry={p.refetch} />}
      {p.data && !products.length && <p className='panel p-5 text-sm text-muted'>No products yet. Use "Check now" on the Prices page, or wait for the daily check.</p>}
      {current && <div className='grid items-start gap-8 lg:grid-cols-2'>
        <SectionClean title='Products'><ul className='panel max-h-[32rem] divide-y divide-line overflow-y-auto'>{products.map(x => <li key={x._id} className={`flex items-center gap-2 pr-2 ${x._id === current._id ? 'bg-soft' : ''}`}><button type='button' aria-pressed={x._id === current._id} onClick={() => setPicked(x._id)} className='flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 text-left text-sm'><span className='min-w-0 truncate font-medium'>{x.title}</span><span className='shrink-0 text-right'><span className='block font-semibold'>{rs(x.currentPrice)}</span>{x.trend !== 'SAME' && <span className={`block text-xs ${x.trend === 'DOWN' ? 'text-accent' : 'text-bad'}`}>{x.trend === 'DOWN' ? 'Down' : 'Up'} from {rs(x.lastPrice)}</span>}</span></button>{x.url && /^https?:/.test(x.url) && <a href={x.url} target='_blank' rel='noreferrer' aria-label={`Open ${x.title} in the shop`} className='flex h-10 w-10 items-center justify-center'><ExternalLink className='h-4 w-4' /></a>}</li>)}</ul></SectionClean>
        <SectionClean title='Price history' description={current.title}><div className='panel p-4'>{h.data ? <PriceTrendChart data={h.data.map(x => ({ date: new Date(x.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), price: x.price }))} /> : <Skeleton rows={1} className='h-52' />}</div></SectionClean>
      </div>}
      {asking && <Dialog title='Stop watching this page?' onClose={() => setAsking(false)}><p className='text-sm text-ink'>{t.data.name} and its price history will be deleted.</p><div className='mt-5 flex justify-end gap-2'><Button variant='outline' onClick={() => setAsking(false)}>Keep it</Button><Button variant='danger' loading={remove.isLoading} onClick={() => remove.mutate()}>Stop and delete</Button></div></Dialog>}
    </PageContainer>
  )
}
