import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, CircleSlash, Clock, Plus, RotateCw, Trash2 } from 'lucide-react'
import { admin, type BankSource } from '../../api'
import { useAction, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import Dialog from '../../components/ui/Dialog'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Bits'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { day } from '../../utils/format'

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
function Status({ s }: { s: BankSource }) {
  const [Icon, text, tone] = !s.supported ? [CircleSlash, 'Not automatic', 'text-gray-600'] as const : !s.last ? [Clock, 'Not run yet', 'text-gray-600'] as const
    : s.last.status === 'ok' ? [CheckCircle2, 'Working', 'text-brandGreen-text'] as const : [AlertTriangle, { partial: 'Some pages failed', suspect: 'Check the layout', blocked: 'Refused by the site', error: 'Failed' }[s.last.status], 'text-amber-800'] as const
  return <span className={`flex items-center gap-1.5 whitespace-nowrap font-semibold ${tone}`}><Icon className='h-4 w-4' aria-hidden />{text}</span>
}

function OfferForm({ onClose }: { onClose: () => void }) {
  const { banks, data } = useCatalog(), [f, setF] = useState({ bankId: '', merchant: '', title: '', category: '', type: 'both', minSpend: '', maxDiscount: '', validFrom: '', validTo: '', sourceUrl: '' })
  const input = (k: keyof typeof f, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <input className='field' value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} {...props} />
  const add = useAction(admin.createOffer, { done: 'Offer published', refresh: ['manual', 'sources-admin', 'offers', 'catalog', 'home'], after: onClose })
  return (
    <Dialog title='Add an offer by hand' onClose={onClose}>
      <form className='space-y-4' onSubmit={e => { e.preventDefault(); add.mutate({ ...f, cardTypes: f.type === 'both' ? ['credit', 'debit'] : [f.type] }) }}>
        <div className='grid grid-cols-2 gap-3'>
          <Field label='Bank'><select required className='field' value={f.bankId} onChange={e => setF({ ...f, bankId: e.target.value })}><option value='' disabled>Choose</option>{banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label='Cards'><select className='field' value={f.type} onChange={e => setF({ ...f, type: e.target.value })}><option value='both'>Credit and debit</option><option value='credit'>Credit</option><option value='debit'>Debit</option></select></Field>
        </div>
        <Field label='Shop'>{input('merchant', { required: true, maxLength: 160 })}</Field>
        <Field label='Offer' hint='Write it as the bank does. "20% off with Visa" sets the discount and the card logo.'>{input('title', { required: true, maxLength: 300 })}</Field>
        <Field label='Category'><select className='field' value={f.category} onChange={e => setF({ ...f, category: e.target.value })}><option value=''>Work it out</option>{Object.entries(data?.categories || {}).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <div className='grid grid-cols-2 gap-3'><Field label='Minimum bill'>{input('minSpend', { inputMode: 'numeric' })}</Field><Field label='Most they can save'>{input('maxDiscount', { inputMode: 'numeric' })}</Field><Field label='Starts'>{input('validFrom', { type: 'date' })}</Field><Field label='Ends'>{input('validTo', { type: 'date' })}</Field></div>
        <Field label='Link to the bank page'>{input('sourceUrl', { type: 'url', placeholder: 'https://' })}</Field>
        <Button type='submit' className='w-full' loading={add.isLoading}>Publish offer</Button>
      </form>
    </Dialog>
  )
}

export default function BankSources() {
  const [adding, setAdding] = useState(false), [busy, setBusy] = useState(false)
  const { data, isLoading, isError, error, refetch } = useQuery(['sources-admin'], admin.sources, { refetchInterval: busy ? 4000 : 30000, onSuccess: d => { if (!d.running) setBusy(false) } })
  const manual = useQuery(['manual'], admin.manualOffers), R = ['sources-admin', 'manual', 'offers', 'catalog', 'home']
  const all = useAction((_: void) => admin.runAll(), { done: 'Refreshing every bank. This takes a few minutes.', refresh: R, after: () => setBusy(true) }), one = useAction((id: string) => admin.runSource(id), { done: 'Refresh started', refresh: R, after: () => setBusy(true) }), remove = useAction((id: string) => admin.deleteOffer(id), { done: 'Offer deleted', refresh: R })
  return (
    <PageContainer title='Bank sources' description='Bank sites are read every morning. If a site changes or refuses, its last good offers stay until they expire.' actions={<><Button variant='outline' loading={data?.running} leftIcon={<RotateCw className='h-4 w-4' />} onClick={() => all.mutate()}>{data?.running ? 'Refreshing' : 'Refresh all'}</Button><Button leftIcon={<Plus className='h-4 w-4' />} onClick={() => setAdding(true)}>Add offer</Button></>}>
      {isLoading && <Skeleton rows={6} className='h-14' />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {data && <div className='panel overflow-x-auto'><table className='w-full text-left text-sm'>
        <thead className='border-b border-gray-200 text-xs text-gray-600'><tr>{['Bank', 'Status', 'Live offers', 'Last run', ''].map(h => <th key={h} scope='col' className='px-4 py-3 font-semibold'>{h || <span className='sr-only'>Refresh</span>}</th>)}</tr></thead>
        <tbody className='divide-y divide-gray-100'>{data.data.map(s => <tr key={s.id}><td className='min-w-[200px] px-4 py-3'><a href={s.url} target='_blank' rel='noreferrer'>{s.name}</a>{(s.reason || s.last?.message) && <div className='text-xs text-gray-600'>{s.reason || s.last?.message}</div>}</td><td className='px-4 py-3'><Status s={s} /></td><td className='px-4 py-3 tabular-nums'>{s.live}{s.manual > 0 && <span className='text-xs text-gray-600'> + {s.manual} by hand</span>}</td><td className='whitespace-nowrap px-4 py-3 text-gray-700'>{s.last ? <>{when(s.last.createdAt)}<div className='text-xs text-gray-600'>{s.last.added} new, {s.last.removed} removed</div></> : 'Never'}</td><td className='px-2'>{s.supported && <Button variant='icon' aria-label={`Refresh ${s.name}`} onClick={() => one.mutate(s.id)}><RotateCw className='h-4 w-4' /></Button>}</td></tr>)}</tbody></table></div>}
      {!!manual.data?.length && <SectionClean className='mt-8' title='Added by hand'><ul className='panel divide-y divide-gray-100'>{manual.data.map(o => <li key={o._id} className='flex items-center gap-3 px-4 py-2 text-sm'><span className='min-w-0 flex-1'><span className='font-semibold'>{o.merchant}</span> <span className='text-gray-700'>{o.title}</span><span className='block text-xs text-gray-600'>{o.bank}{o.validTo && `, until ${day(o.validTo)}`}</span></span><Button variant='icon' aria-label={`Delete ${o.merchant} offer`} onClick={() => remove.mutate(o._id)}><Trash2 className='h-4 w-4' /></Button></li>)}</ul></SectionClean>}
      {adding && <OfferForm onClose={() => setAdding(false)} />}
    </PageContainer>
  )
}
