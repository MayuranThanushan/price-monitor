import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react'
import { offers } from '../../api'
import { useCards, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import OfferCard from '../../components/offers/OfferCard'
import Button from '../../components/ui/Button'
import { Chip } from '../../components/ui/Bits'

const KEYS = ['q', 'mine', 'today', 'saved', 'bank', 'category', 'type', 'discount', 'sort', 'page']

// Filters live in the address, so a filtered list can be bookmarked and Back works.
export default function Offers() {
  const [params, setParams] = useSearchParams(), { data: cat, banks } = useCatalog(), { data: cards } = useCards()
  const get = (k: string) => params.get(k) || ''
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k !== 'page') p.delete('page'); setParams(p) }
  const clear = () => setParams(new URLSearchParams())
  const query = Object.fromEntries(KEYS.filter(k => get(k)).map(k => [k, get(k)]))
  const { data, isLoading, isError, error, refetch, isPreviousData } = useQuery(['offers', query], () => offers.list(query), { keepPreviousData: true })
  const filtered = KEYS.some(k => k !== 'sort' && k !== 'page' && get(k))
  const go = (p: number) => { set('page', String(p)); window.scrollTo({ top: 0 }) }
  const Select = ({ k, label, options }: { k: string; label: string; options: [string, string][] }) => (
    <select aria-label={label} value={get(k)} onChange={e => set(k, e.target.value)} className='field sm:!w-auto'>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
  )
  return (
    <PageContainer title='Offers' description={get('q') ? <>Results for "{get('q')}"</> : `Live card offers from ${banks.filter(b => b.offers).length || ''} Sri Lankan banks`}>
      <div className='mb-4 flex flex-wrap items-center gap-2'>
        {!!cards?.length && <Chip on={get('mine') === '1'} onClick={() => set('mine', get('mine') ? '' : '1')}>My cards only</Chip>}
        <Chip on={get('today') === '1'} onClick={() => set('today', get('today') ? '' : '1')}>Valid today</Chip>
        <Chip on={get('saved') === '1'} onClick={() => set('saved', get('saved') ? '' : '1')}>Saved</Chip>
        <div className='grid w-full grid-cols-2 gap-2 sm:ml-auto sm:flex sm:w-auto'>
          {Select({ k: 'bank', label: 'Bank', options: [['', 'All banks'], ...banks.filter(b => b.offers).map(b => [b.id, `${b.short} (${b.offers})`] as [string, string])] })}
          {Select({ k: 'type', label: 'Card type', options: [['', 'Credit and debit'], ['credit', 'Credit'], ['debit', 'Debit']] })}
          {Select({ k: 'discount', label: 'Kind of offer', options: [['', 'All kinds'], ['percent', 'Percent off'], ['cashback', 'Cashback'], ['bogo', '2 for 1'], ['installment', 'Instalments']] })}
          {Select({ k: 'sort', label: 'Sort', options: [['', 'Biggest first'], ['ending', 'Ending soon'], ['new', 'Newest']] })}
        </div>
      </div>
      {cat && data && <div className='-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0'>
        <Chip on={!get('category')} onClick={() => set('category', '')}>All</Chip>
        {Object.entries(cat.categories).filter(([id]) => data.categories[id] || get('category') === id).map(([id, label]) => <Chip key={id} on={get('category') === id} onClick={() => set('category', get('category') === id ? '' : id)}>{label}<span className='font-medium opacity-80'>{data.categories[id] || 0}</span></Chip>)}
      </div>}
      {isLoading && <Skeleton rows={4} className='h-36' />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {data && !isError && <>
        <div className='mb-3 flex items-center justify-between text-sm text-gray-600' aria-live='polite'><span>{data.total.toLocaleString('en-US')} offer{data.total === 1 ? '' : 's'}</span>{filtered && <button type='button' onClick={clear} className='min-h-[38px] font-semibold text-brandGreen-text hover:underline'>Clear filters</button>}</div>
        {data.data.length ? <div className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 ${isPreviousData ? 'opacity-60' : ''}`}>{data.data.map(o => <OfferCard key={o._id} offer={o} />)}</div>
          : <EmptyState icon={<SearchX className='h-6 w-6' />} title={filtered ? 'No offers match' : 'No offers yet'} action={filtered ? <Button variant='secondary' onClick={clear}>Clear filters</Button> : undefined}>{filtered ? 'Try fewer filters or another spelling of the shop.' : 'Offers appear here after the first refresh of the bank sites.'}</EmptyState>}
        {data.pages > 1 && <nav aria-label='Pages' className='mt-8 flex items-center justify-center gap-4 text-sm'>
          <Button variant='outline' size='sm' disabled={data.page <= 1} onClick={() => go(data.page - 1)} leftIcon={<ChevronLeft className='h-4 w-4' />}>Previous</Button>
          <span>Page {data.page} of {data.pages}</span>
          <Button variant='outline' size='sm' disabled={data.page >= data.pages} onClick={() => go(data.page + 1)}>Next<ChevronRight className='h-4 w-4' /></Button>
        </nav>}
      </>}
    </PageContainer>
  )
}
