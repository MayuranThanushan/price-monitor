import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Plus, RotateCw, TrendingDown } from 'lucide-react'
import { trackers } from '../../api'
import { useAction } from '../../hooks/useData'
import { useToast } from '../../context/ToastStore'
import PageContainer from '../../components/ui/PageContainer'
import Button from '../../components/ui/Button'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { rs } from '../../utils/format'

export default function Trackers() {
  const { data, isLoading, isError, error, refetch } = useQuery(['trackers'], trackers.stats), { showToast } = useToast()
  const run = useAction((_: void) => trackers.scrape(), { refresh: ['trackers', 'alerts', 'products'], after: r => { const n = r.summary.reduce((t, s) => t + (s.scraped || 0), 0); showToast(n ? `Checked ${n} prices` : 'No prices could be read from these pages', n ? 'success' : 'info') } })
  return (
    <PageContainer title='Price trackers' description='Watch a shop page and get an alert when a price drops.' actions={<>{!!data?.length && <Button variant='outline' loading={run.isLoading} leftIcon={<RotateCw className='h-4 w-4' />} onClick={() => run.mutate()}>Check now</Button>}<Button to='/trackers/new' leftIcon={<Plus className='h-4 w-4' />}>New tracker</Button></>}>
      {isLoading && <Skeleton />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {data && !data.length && <EmptyState icon={<TrendingDown className='h-6 w-6' />} title='No trackers yet' action={<Button to='/trackers/new'>New tracker</Button>}>Add a shop page that lists products with prices. It works on pages that show prices without needing a browser.</EmptyState>}
      {!!data?.length && <ul className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>{data.map(t => (
        <li key={t._id} className='panel relative p-4 transition hover:border-brandGreen'>
          <h2 className='truncate font-semibold'><Link to={`/trackers/${t._id}`} className='text-brandBlack after:absolute after:inset-0'>{t.label}</Link></h2>
          <p className='truncate text-xs text-gray-600'>{t.baseUrl}</p>
          <dl className='mt-4 grid grid-cols-3 gap-3 text-sm'>{([['Lowest', t.lowestPrice], ['Average', t.avgPrice], ['Target', t.maxPrice]] as const).map(([k, v]) => <div key={k}><dt className='text-xs text-gray-600'>{k}</dt><dd className='font-semibold'>{v != null ? rs(v) : 'Not set'}</dd></div>)}</dl>
          <p className={`mt-3 text-xs ${t.lastError ? 'text-red-700' : 'text-gray-600'}`}>{!t.active ? 'Paused' : t.lastError || (t.productCount ? `${t.productCount} product${t.productCount === 1 ? '' : 's'}` : 'Not checked yet')}</p>
        </li>))}</ul>}
    </PageContainer>
  )
}
