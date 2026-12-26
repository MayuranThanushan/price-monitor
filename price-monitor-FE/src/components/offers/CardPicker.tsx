import { Plus, X } from 'lucide-react'
import type { CardInput, PublicBank } from '../../api'
import { NETWORK, cap } from '../../utils/format'
import { Chip } from '../ui/Bits'

// Tap a bank to add its card, then correct the type or logo if needed.
export default function CardPicker({ banks, value, onChange, max = 6 }: { banks: PublicBank[]; value: CardInput[]; onChange: (v: CardInput[]) => void; max?: number }) {
  const edit = (i: number, x: Partial<CardInput>) => onChange(value.map((c, n) => (n === i ? { ...c, ...x } : c)))
  const add = (b: PublicBank) => {
    const type = b.types.includes('credit') ? 'credit' : b.types[0], network = b.networks.find(n => !value.some(c => c.bankId === b.id && c.network === n)) || b.networks[0]
    onChange([...value, { bankId: b.id, type, network, tier: '', nickname: '' }])
  }
  // Cards kept from the front page can be here before the bank list has loaded.
  if (!banks.length) return <div role='status' aria-label='Loading' className='h-40 animate-pulse rounded-panel bg-sunk' />
  return (
    <div>
      <ul className='flex flex-wrap gap-2'>{banks.map(b => <li key={b.id}><button type='button' disabled={value.length >= max} onClick={() => add(b)} aria-label={`Add a ${b.name} card`} className='chip !pl-3'><span aria-hidden className='h-4 w-6 rounded-[4px] ring-1 ring-black/10' style={{ background: b.color }} />{b.short}<Plus className='h-3.5 w-3.5 text-accent' aria-hidden /></button></li>)}</ul>
      {!value.length && <p className='mt-4 rounded-panel border-2 border-dashed border-line px-5 py-10 text-[15px] text-muted'>Your cards will appear here. Tap a bank twice if you have two cards from it.</p>}
      {value.length > 0 && <ul className='mt-4 space-y-2'>{value.map((c, i) => { const b = banks.find(x => x.id === c.bankId); return b && (
        <li key={i} className='animate-rise relative rounded-tile border border-line bg-surface p-3 pr-12 text-ink'>
          <div className='mb-2 flex items-center gap-2 font-bold'><span aria-hidden className='h-6 w-[38px] rounded-[5px] ring-1 ring-black/10' style={{ background: b.color }} />{b.name}</div>
          <div className='flex flex-wrap gap-1.5'>
            <span role='group' aria-label={`${b.name} card type`} className='contents'>{b.types.length > 1 && b.types.map(t => <Chip key={t} on={c.type === t} className='!min-h-[36px] !px-3' onClick={() => edit(i, { type: t })}>{cap(t)}</Chip>)}</span>
            {b.types.length > 1 && b.networks.length > 1 && <span aria-hidden className='mx-1 my-1.5 w-px bg-line' />}
            <span role='group' aria-label={`${b.name} card logo`} className='contents'>{b.networks.length > 1 && b.networks.map(n => <Chip key={n} on={c.network === n} className='!min-h-[36px] !px-3' onClick={() => edit(i, { network: n })}>{NETWORK[n]}</Chip>)}</span>
          </div>
          <button type='button' aria-label={`Remove the ${b.name} card`} onClick={() => onChange(value.filter((_, n) => n !== i))} className='absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sunk hover:text-ink'><X className='h-4 w-4' /></button>
        </li>) })}</ul>}
    </div>
  )
}

// Cards chosen on the front page are kept in this tab only, and added after sign-up.
const KEY = 'pm_try_cards'
export const keptCards = (): CardInput[] => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]') } catch { return [] } }
export const keepCards = (c: CardInput[]) => (c.length ? sessionStorage.setItem(KEY, JSON.stringify(c)) : sessionStorage.removeItem(KEY))
