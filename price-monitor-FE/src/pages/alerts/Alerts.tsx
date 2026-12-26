import { useQuery } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { alerts } from '../../api'
import { useAction } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import Button from '../../components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { rs } from '../../utils/format'

export default function Alerts() {
  const { data, isLoading, isError, error, refetch } = useQuery(['alerts', 'all'], () => alerts.list())
  const read = useAction(alerts.read, { refresh: ['alerts'] }), all = useAction((_: void) => alerts.readAll(), { done: 'All marked as read', refresh: ['alerts'] })
  return (
    <PageContainer section='prices' title='Prices' description='Drops and target prices we spotted on the pages you watch.' actions={data?.some(a => !a.read) && <Button variant='outline' loading={all.isLoading} leftIcon={<Check className='h-4 w-4' />} onClick={() => all.mutate()}>Mark all read</Button>}>
      {isLoading && <Skeleton />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {data && !data.length && <EmptyState title='No price drops yet' action={<Button to='/trackers'>See watched pages</Button>}>You will see one here when a tracked price drops or reaches your target.</EmptyState>}
      {!!data?.length && <ul className='panel divide-y divide-line'>{data.map(a => (
        <li key={a._id} className='flex items-center gap-4 p-4'>
          <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${a.read ? 'bg-line' : 'bg-fill'}`} />
          <div className='min-w-0 flex-1 text-sm'><div className={a.read ? '' : 'font-semibold'}>{a.productTitle}{!a.read && <span className='sr-only'> (new)</span>}</div><div className='text-ink'>{a.type === 'drop' && a.oldPrice != null ? `Down from ${rs(a.oldPrice)} to ${rs(a.newPrice)}` : `Now ${rs(a.newPrice)}, at or below your target`}</div><div className='text-xs text-muted'>{new Date(a.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}{a.productUrl && /^https?:/.test(a.productUrl) && <a href={a.productUrl} target='_blank' rel='noreferrer' className='link ml-3'>View in shop</a>}</div></div>
          {!a.read && <Button variant='outline' size='sm' aria-label={`Mark ${a.productTitle} as read`} onClick={() => read.mutate(a._id)}>Mark read</Button>}
        </li>))}</ul>}
    </PageContainer>
  )
}
