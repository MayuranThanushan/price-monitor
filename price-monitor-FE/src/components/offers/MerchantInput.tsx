import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { offers, type Merchant } from '../../api'
import { ShopLogo } from '../ui/Bits'

interface Props { id: string; value: string; onChange: (v: string) => void; onPick: (v: string) => void; search?: (q: string) => Promise<Merchant[]>; autoFocus?: boolean; big?: boolean }

// A text box with suggestions, following the ARIA combobox pattern.
export default function MerchantInput({ id, value, onChange, onPick, search = offers.merchants, autoFocus, big }: Props) {
  const [open, setOpen] = useState(false), [active, setActive] = useState(-1), [q, setQ] = useState(value)
  useEffect(() => { const t = setTimeout(() => setQ(value.trim()), 200); return () => clearTimeout(t) }, [value])
  const { data: rows = [], isPreviousData } = useQuery(['merchants', search === offers.merchants ? 'mine' : 'public', q], () => search(q), { enabled: open, keepPreviousData: true, staleTime: 60000 })
  // While the next list loads, keep only the names that still fit what was typed.
  const typed = value.trim().toLowerCase(), data = q === value.trim() && !isPreviousData ? rows : rows.filter(m => m.name.toLowerCase().includes(typed))
  const pick = (name: string) => { onPick(name); setOpen(false); setActive(-1) }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); if (data.length) setActive(a => (a + (e.key === 'ArrowDown' ? 1 : a < 0 ? 0 : -1) + data.length) % data.length) }
    else if (e.key === 'Enter' && open && data[active]) { e.preventDefault(); pick(data[active].name) }
    else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false) }
  }
  const show = open && data.length > 0
  return (
    <div className='relative' onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <input id={id} required role='combobox' aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete='list' aria-activedescendant={show && active >= 0 ? `${id}-${active}` : undefined} autoComplete='off' data-autofocus={autoFocus || undefined} className={`field ${big ? 'min-h-[54px] text-lg font-semibold' : ''}`} placeholder='Keells, Hilton, Abans' value={value}
        onChange={e => { onChange(e.target.value); setOpen(true); setActive(-1) }} onFocus={() => { if (!autoFocus) setOpen(true) }} onClick={() => setOpen(true)} onKeyDown={key} />
      {show && <ul id={`${id}-list`} role='listbox' aria-label='Shops' className='absolute z-20 mt-1.5 max-h-80 w-full overflow-y-auto rounded-panel border border-line bg-surface p-1.5 text-ink shadow-xl'>
        {data.map((m, i) => <li key={m.key} id={`${id}-${i}`} role='option' aria-selected={i === active} onMouseDown={e => { e.preventDefault(); pick(m.name) }} onMouseEnter={() => setActive(i)} className={`flex cursor-pointer items-center gap-3 rounded-tile px-2 py-1.5 text-sm ${i === active ? 'bg-sunk' : ''}`}><ShopLogo src={m.logo} name={m.name} className='h-10 w-10 !text-sm' /><span className='min-w-0 flex-1 truncate font-semibold'>{m.name}</span><span className='shrink-0 text-xs text-muted'>{m.banks} bank{m.banks === 1 ? '' : 's'}</span></li>)}
      </ul>}
    </div>
  )
}
