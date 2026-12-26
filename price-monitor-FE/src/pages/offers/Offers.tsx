import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react'
import { offers } from '../../api'
import { useCards, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import OfferCard from '../../components/offers/OfferCard'
import Button from '../../components/ui/Button'
import Dialog from '../../components/ui/Dialog'
import { Chip, Field } from '../../components/ui/Bits'

const KEYS = ['q', 'mine', 'today', 'saved', 'bank', 'category', 'type', 'discount', 'sort', 'page']

// Filters live in the address, so a filtered list can be bookmarked and Back works.
export default function Offers() {
  const [params, setParams] = useSearchParams(), { data: cat, banks } = useCatalog(), { data: cards } = useCards(), [more, setMore] = useState(false)
  const get = (k: string) => params.get(k) || ''
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k !== 'page') p.delete('page'); setParams(p, { replace: k === 'q' }) }
  const clear = () => { setParams(new URLSearchParams()); setText('') }
  const [text, setText] = useState(get('q'))
  useEffect(() => { setText(get('q')) }, [params.get('q')])
  useEffect(() => { if (text.trim() === get('q')) return; const t = setTimeout(() => set('q', text.trim()), 350); return () => clearTimeout(t) }, [text])
  const query = Object.fromEntries(KEYS.filter(k => get(k)).map(k => [k, get(k)]))
  const { data, isLoading, isError, error, refetch, isPreviousData } = useQuery(['offers', query], () => offers.list(query), { keepPreviousData: true })
  const filtered = KEYS.some(k => k !== 'sort' && k !== 'page' && get(k)), extra = ['bank', 'type', 'discount'].filter(k => get(k)).length
  const go = (p: number) => { set('page', String(p)); window.scrollTo({ top: 0 }) }
  const SELECTS: [string, string, [string, string][]][] = [
    ['bank', 'Bank', [['', 'All banks'], ...banks.filter(b => b.offers).map(b => [b.id, `${b.short} (${b.offers})`] as [string, string])]],
    ['type', 'Card type', [['', 'Any card type'], ['credit', 'Credit'], ['debit', 'Debit']]],
    ['discount', 'Kind of offer', [['', 'All kinds'], ['percent', 'Percent off'], ['cashback', 'Cashback'], ['bogo', '2 for 1'], ['installment', 'Instalments']]],
    ['sort', 'Sort', [['', 'Biggest first'], ['ending', 'Ending soon'], ['new', 'Newest']]]
  ]
  const select = ([k, label, options]: (typeof SELECTS)[number]) => <select key={k} aria-label={label} value={get(k)} onChange={e => set(k, e.target.value)} className='field'>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
  return (
    <PageContainer title='Offers' description={`Every live card offer we can read, from ${banks.filter(b => b.offers).length || ''} Sri Lankan banks.`}>
      <div className='relative'>
        <Search className='pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted' aria-hidden />
        <input type='search' aria-label='Search offers' placeholder='Search a shop, food, hotel or town' value={text} onChange={e => setText(e.target.value)} className='field !min-h-[54px] !pl-12 text-base font-medium' />
      </div>
      <div className='mt-3 flex items-center gap-2'>
        <div className='rail !mx-0 min-w-0 flex-1 !gap-2 !px-0 !pb-0'>
          {!!cards?.length && <Chip on={get('mine') === '1'} onClick={() => set('mine', get('mine') ? '' : '1')}>My cards</Chip>}
          <Chip on={get('today') === '1'} onClick={() => set('today', get('today') ? '' : '1')}>Today</Chip>
          <Chip on={get('saved') === '1'} onClick={() => set('saved', get('saved') ? '' : '1')}>Saved</Chip>
        </div>
        <Button variant='outline' size='sm' className='!rounded-full lg:hidden' leftIcon={<SlidersHorizontal className='h-4 w-4' />} onClick={() => setMore(true)}>Filters{extra > 0 && ` (${extra})`}</Button>
        <div className='hidden gap-2 lg:flex'>{SELECTS.map(select)}</div>
      </div>
      {cat && data && <div className='mt-5 border-b border-line'><div role='group' aria-label='Category' className='rail !gap-6 !pb-0 sm:!mx-0 sm:!px-0'>
        {[['', 'Everything'], ...Object.entries(cat.categories).filter(([id]) => data.categories[id] || get('category') === id)].map(([id, label]) => { const on = get('category') === id; return <button key={id} type='button' aria-pressed={on} onClick={() => set('category', id)} className={`flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap border-b-[3px] text-sm font-bold ${on ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{label}{id && <span className='text-xs font-semibold text-muted'>{data.categories[id] || 0}</span>}</button> })}
      </div></div>}
      <div className='mt-4'>
        {isLoading && <Skeleton rows={4} className='h-36' />}
        {isError && <ErrorState error={error} retry={refetch} />}
        {data && !isError && <>
          <div className='mb-3 flex min-h-[40px] items-center justify-between text-sm font-semibold text-muted' aria-live='polite'><span>{data.total.toLocaleString('en-US')} offer{data.total === 1 ? '' : 's'}</span>{filtered && <button type='button' onClick={clear} className='link min-h-[40px]'>Clear all</button>}</div>
          {data.data.length ? <div className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${isPreviousData ? 'opacity-60' : ''}`}>{data.data.map(o => <OfferCard key={o._id} offer={o} allMine={get('mine') === '1'} />)}</div>
            : <EmptyState title={filtered ? 'No offers match' : 'No offers yet'} action={filtered ? <Button variant='outline' onClick={clear}>Clear all</Button> : undefined}>{filtered ? 'Try fewer filters or another spelling of the shop.' : 'Offers appear here after the first refresh of the bank sites.'}</EmptyState>}
          {data.pages > 1 && <nav aria-label='Pages' className='mt-8 flex items-center justify-center gap-4 text-sm font-semibold'>
            <Button variant='outline' size='sm' disabled={data.page <= 1} onClick={() => go(data.page - 1)} leftIcon={<ChevronLeft className='h-4 w-4' />}>Previous</Button>
            <span>{data.page} of {data.pages}</span>
            <Button variant='outline' size='sm' disabled={data.page >= data.pages} onClick={() => go(data.page + 1)}>Next<ChevronRight className='h-4 w-4' /></Button>
          </nav>}
        </>}
      </div>
      {more && <Dialog title='Filters' onClose={() => setMore(false)}><div className='space-y-4'>{SELECTS.map(s => <Field key={s[0]} label={s[1]}>{select(s)}</Field>)}<Button className='w-full' onClick={() => setMore(false)}>Show {data?.total.toLocaleString('en-US')} offers</Button></div></Dialog>}
    </PageContainer>
  )
}
