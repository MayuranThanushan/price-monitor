import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import type { UserCard } from '../../types'
import { cards as cardApi, type CardInput } from '../../api'
import { useAction, useCards, useCatalog } from '../../hooks/useData'
import PageContainer from '../../components/ui/PageContainer'
import SectionClean from '../../components/ui/SectionClean'
import Dialog from '../../components/ui/Dialog'
import Button from '../../components/ui/Button'
import { CardVisual, Chip, Field } from '../../components/ui/Bits'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { NETWORK, cap, cardName } from '../../utils/format'

const REFRESH = ['cards', 'offers', 'home', 'compare', 'calendar', 'offer']

function CardForm({ card, onClose }: { card?: UserCard; onClose: () => void }) {
  const { banks, bank, data } = useCatalog()
  const [c, setC] = useState<CardInput>(card ? { bankId: card.bankId, type: card.type, network: card.network, tier: card.tier, nickname: card.nickname } : { bankId: '', type: 'credit', network: 'visa', tier: '', nickname: '' })
  const b = bank(c.bankId)
  const save = useAction((v: CardInput) => card ? cardApi.update(card._id, v) : cardApi.create(v), { done: card ? 'Card updated' : 'Card added', refresh: REFRESH, after: onClose })
  const pickBank = (id: string) => { const n = bank(id); if (n) setC({ ...c, bankId: id, type: n.types.includes(c.type) ? c.type : n.types[0], network: n.networks.includes(c.network) ? c.network : n.networks[0] }) }
  return (
    <Dialog title={card ? 'Edit card' : 'Add a card'} onClose={onClose}>
      <form className='space-y-5' onSubmit={e => { e.preventDefault(); save.mutate(c) }}>
        <div className='mx-auto max-w-[260px]'><CardVisual card={c} bank={b} /></div>
        <Field label='Bank'><select required className='field' value={c.bankId} onChange={e => pickBank(e.target.value)}><option value='' disabled>Choose your bank</option>{banks.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        {b && !b.automatic && <p className='rounded-tile bg-warnsoft px-3 py-2 text-sm text-warn'>{b.offers ? 'Offers for this bank are added by hand, so the list may be incomplete.' : `We cannot read ${b.short} offers automatically yet.`} <a href={b.url} target='_blank' rel='noreferrer' className='text-warn underline'>See the bank's site</a></p>}
        {b && <>
          <div><div className='mb-1.5 text-sm font-semibold'>Type</div><div role='group' aria-label='Type' className='flex gap-2'>{b.types.map(t => <Chip key={t} on={c.type === t} onClick={() => setC({ ...c, type: t })}>{cap(t)}</Chip>)}</div></div>
          <div><div className='mb-1.5 text-sm font-semibold'>Logo on the card</div><div role='group' aria-label='Logo on the card' className='flex flex-wrap gap-2'>{b.networks.map(n => <Chip key={n} on={c.network === n} onClick={() => setC({ ...c, network: n })}>{NETWORK[n]}</Chip>)}</div></div>
          <Field label='Card level' hint='Printed on the card, such as Platinum or Signature. Some offers need it.'><select className='field' value={c.tier} onChange={e => setC({ ...c, tier: e.target.value })}><option value=''>Not sure</option>{data?.tiers.map(t => <option key={t} value={t}>{cap(t)}</option>)}</select></Field>
          <Field label='Nickname (optional)' hint='Never enter your card number.'><input className='field' maxLength={40} value={c.nickname} onChange={e => setC({ ...c, nickname: e.target.value })} /></Field>
        </>}
        <Button type='submit' className='w-full' disabled={!b} loading={save.isLoading}>{card ? 'Save changes' : 'Add card'}</Button>
      </form>
    </Dialog>
  )
}

export default function Cards() {
  const { data: list, isLoading, isError, error, refetch } = useCards(), { banks, bank } = useCatalog()
  const [form, setForm] = useState<UserCard | 'new' | null>(null), [removing, setRemoving] = useState<UserCard | null>(null)
  const remove = useAction((id: string) => cardApi.remove(id), { done: 'Card removed', refresh: REFRESH, after: () => setRemoving(null) })
  const add = <Button leftIcon={<Plus className='h-4 w-4' />} onClick={() => setForm('new')}>Add card</Button>
  return (
    <PageContainer section='wallet' title='Wallet' description='Offers are matched to these cards. We keep the bank and card type, never the number.' actions={!!list?.length && add}>
      {isLoading && <Skeleton rows={1} className='h-48' />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {list && !list.length && <EmptyState title='Your wallet is empty' action={<Button to='/welcome'>Add my cards</Button>}>Choose the bank, credit or debit, and the logo on the card. It takes a few seconds.</EmptyState>}
      {!!list?.length && <ul className='grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3'>{list.map(c => { const b = bank(c.bankId); return (
        <li key={c._id}><CardVisual card={c} bank={b} />
          <div className='mt-2 flex items-center justify-between gap-2'>{b?.offers ? <Link to={`/offers?bank=${c.bankId}&mine=1`} className='link text-sm'>See its offers</Link> : <span className='text-sm text-muted'>No offers read yet</span>}
            <div className='flex'><Button variant='icon' aria-label={`Edit ${cardName(c, b?.short)}`} onClick={() => setForm(c)}><Pencil className='h-4 w-4' /></Button><Button variant='icon' aria-label={`Remove ${cardName(c, b?.short)}`} onClick={() => setRemoving(c)}><Trash2 className='h-4 w-4' /></Button></div></div>
        </li>) })}</ul>}
      <SectionClean className='mt-14' title='Banks we cover'>
        <ul className='panel divide-y divide-line'>{banks.map(b => <li key={b.id} className='flex items-center gap-3 px-4 py-3 text-sm'><span aria-hidden className='h-6 w-[38px] shrink-0 rounded-[5px] ring-1 ring-black/10' style={{ background: b.color }} /><span className='min-w-0 flex-1'><span className='font-semibold'>{b.name}</span>{!b.automatic && <span className='block text-xs text-muted'>{b.reason}</span>}</span><span className='shrink-0 text-ink'>{b.offers ? `${b.offers.toLocaleString('en-US')} offers` : b.automatic ? 'Waiting for refresh' : 'Not automatic'}</span><a href={b.url} target='_blank' rel='noreferrer' aria-label={`${b.name} offers page`} className='flex h-9 w-9 shrink-0 items-center justify-center'><ExternalLink className='h-4 w-4' /></a></li>)}</ul>
      </SectionClean>
      {form && <CardForm card={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
      {removing && <Dialog title='Remove this card?' onClose={() => setRemoving(null)}><p className='text-sm text-ink'>{cardName(removing, bank(removing.bankId)?.name)} will no longer be used to find offers. Reminders you set stay active.</p><div className='mt-5 flex justify-end gap-2'><Button variant='outline' onClick={() => setRemoving(null)}>Keep card</Button><Button variant='danger' loading={remove.isLoading} onClick={() => remove.mutate(removing._id)}>Remove card</Button></div></Dialog>}
    </PageContainer>
  )
}
