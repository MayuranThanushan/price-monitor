import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PiggyBank, Trash2 } from 'lucide-react'
import { savings } from '../../api'
import { useAction, useCards, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import StatCard from '../../components/dashboard/StatCard'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Bits'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { cardName, day, monthName, rs, today } from '../../utils/format'

export default function SavingsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery(['savings'], savings.list), { data: cards = [] } = useCards(), { bank } = useCatalog()
  const blank = { merchant: '', spent: '', saved: '', date: today(), cardLabel: '' }, [f, setF] = useState(blank)
  const add = useAction(savings.create, { done: 'Saving added', refresh: ['savings'], after: () => setF(blank) }), remove = useAction((id: string) => savings.remove(id), { done: 'Entry deleted', refresh: ['savings'] })
  const max = Math.max(1, ...(data?.months.map(m => m.saved) || []))
  return (
    <PageContainer title='Savings' description='Keep a record of what your cards save you.'>
      {isLoading && <Skeleton />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {data && <div className='grid items-start gap-8 lg:grid-cols-[1fr_340px]'>
        <div className='space-y-8'>
          <div className='grid grid-cols-2 gap-4'><StatCard label='This month' value={rs(data.thisMonth)} /><StatCard label='All time' value={rs(data.total)} /></div>
          {data.items.length > 0 && <SectionClean title='Saved each month'>
            <div className='panel p-5'><div className='flex h-44 items-end gap-3 border-b border-gray-300'>
              {data.months.map(m => <div key={m.month} tabIndex={0} role='img' className='group relative flex h-full flex-1 flex-col items-center justify-end' aria-label={`${monthName(m.month)}: ${rs(m.saved)}`}>
                <span role='tooltip' className='pointer-events-none absolute -top-2 z-10 hidden whitespace-nowrap rounded bg-brandBlack px-2 py-1 text-xs text-white group-hover:block group-focus:block'>{monthName(m.month)}: {rs(m.saved)}</span>
                {m.saved > 0 && <span aria-hidden className='mb-1 text-xs font-semibold text-gray-700'>{m.saved >= 1000 ? `${(m.saved / 1000).toFixed(m.saved >= 10000 ? 0 : 1)}k` : Math.round(m.saved)}</span>}
                <div className='w-full max-w-[24px] rounded-t bg-brandGreen group-hover:bg-brandGreen-text' style={{ height: `${m.saved / max * 78}%` }} />
              </div>)}</div>
              <div aria-hidden className='mt-2 flex gap-3 text-center text-xs text-gray-600'>{data.months.map(m => <span key={m.month} className='flex-1'>{monthName(m.month).slice(0, 3)}</span>)}</div></div>
          </SectionClean>}
          <SectionClean title='Log'>{data.items.length ? <ul className='panel divide-y divide-gray-100'>{data.items.map(s => <li key={s._id} className='flex items-center gap-3 px-4 py-3 text-sm'><span className='w-16 shrink-0 text-gray-600'>{day(s.date)}</span><span className='min-w-0 flex-1'><span className='block truncate font-semibold'>{s.merchant}</span><span className='block truncate text-xs text-gray-600'>{rs(s.spent)} bill{s.cardLabel && `, ${s.cardLabel}`}</span></span><span className='font-bold text-brandGreen-text'>{rs(s.saved)}</span><Button variant='icon' aria-label={`Delete ${s.merchant} entry`} onClick={() => remove.mutate(s._id)}><Trash2 className='h-4 w-4' /></Button></li>)}</ul>
            : <EmptyState icon={<PiggyBank className='h-6 w-6' />} title='Nothing logged yet'>Add what you saved, or use "I used this" on the Best card page.</EmptyState>}</SectionClean>
        </div>
        <form className='panel space-y-4 p-5' onSubmit={e => { e.preventDefault(); add.mutate({ ...f, spent: +f.spent, saved: +f.saved }) }}>
          <h2 className='font-semibold'>Add a saving</h2>
          <Field label='Shop'><input required maxLength={160} className='field' value={f.merchant} onChange={e => setF({ ...f, merchant: e.target.value })} /></Field>
          <div className='grid grid-cols-2 gap-3'><Field label='Bill (Rs.)'><input required inputMode='numeric' className='field' value={f.spent} onChange={e => setF({ ...f, spent: e.target.value.replace(/\D/g, '') })} /></Field><Field label='Saved (Rs.)'><input required inputMode='numeric' className='field' value={f.saved} onChange={e => setF({ ...f, saved: e.target.value.replace(/\D/g, '') })} /></Field></div>
          <Field label='Date'><input type='date' required max={today()} className='field' value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></Field>
          {cards.length > 0 && <Field label='Card (optional)'><select className='field' value={f.cardLabel} onChange={e => setF({ ...f, cardLabel: e.target.value })}><option value=''>Not set</option>{cards.map(c => { const n = cardName(c, bank(c.bankId)?.short); return <option key={c._id}>{n}</option> })}</select></Field>}
          <Button type='submit' className='w-full' loading={add.isLoading}>Add</Button>
        </form>
      </div>}
    </PageContainer>
  )
}
