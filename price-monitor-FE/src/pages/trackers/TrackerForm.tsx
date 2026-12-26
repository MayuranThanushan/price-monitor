import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { trackers, type Tracker } from '../../api'
import { useAction } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Bits'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'

export default function TrackerForm() {
  const { id } = useParams(), nav = useNavigate(), [f, setF] = useState({ name: '', baseUrl: '', keywords: '', maxPrice: '', active: true })
  const q = useQuery(['tracker', id], () => trackers.get(id!), { enabled: !!id })
  useEffect(() => { if (q.data) setF({ name: q.data.name, baseUrl: q.data.baseUrl, keywords: q.data.keywords.join(', '), maxPrice: q.data.maxPrice != null ? String(q.data.maxPrice) : '', active: q.data.active }) }, [q.data])
  const save = useAction((p: Partial<Tracker>) => id ? trackers.update(id, p) : trackers.create(p), { done: id ? 'Saved' : 'Now watching this page', refresh: ['trackers', 'tracker'], after: t => nav(`/trackers/${t._id}`) })
  return (
    <PageContainer title={id ? 'Edit watched page' : 'Watch a page'}>
      {q.isError && <ErrorState error={q.error} retry={q.refetch} />}
      {id && q.isLoading ? <Skeleton /> : !q.isError && (
        <form className='panel max-w-xl space-y-4 p-6' onSubmit={e => { e.preventDefault(); save.mutate({ name: f.name, baseUrl: f.baseUrl, keywords: f.keywords.split(',').map(s => s.trim()).filter(Boolean), maxPrice: f.maxPrice ? +f.maxPrice : null, active: f.active }) }}>
          <Field label='Name'><input required maxLength={100} className='field' value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
          <Field label='Shop page address' hint='A category or search page that lists products.'><input required type='url' placeholder='https://' className='field' value={f.baseUrl} onChange={e => setF({ ...f, baseUrl: e.target.value })} /></Field>
          <Field label='Keywords (optional)' hint='Separate with commas, up to 10. Only matching products are tracked.'><input className='field' value={f.keywords} onChange={e => setF({ ...f, keywords: e.target.value })} /></Field>
          <Field label='Target price in Rs. (optional)' hint='You get an alert when a price falls to this or lower.'><input inputMode='numeric' className='field' value={f.maxPrice} onChange={e => setF({ ...f, maxPrice: e.target.value.replace(/\D/g, '') })} /></Field>
          <label className='flex min-h-[38px] items-center gap-3 text-sm'><input type='checkbox' className='h-5 w-5 accent-[rgb(var(--accent))]' checked={f.active} onChange={e => setF({ ...f, active: e.target.checked })} />Check this page every day</label>
          <div className='flex gap-2'><Button type='submit' loading={save.isLoading}>{id ? 'Save changes' : 'Start watching'}</Button><Button variant='subtle' onClick={() => nav(-1)}>Cancel</Button></div>
        </form>)}
    </PageContainer>
  )
}
