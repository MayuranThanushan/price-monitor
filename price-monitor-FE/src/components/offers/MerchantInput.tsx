import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { offers } from '../../api'

interface Props { id: string; value: string; onChange: (v: string) => void; onPick: (v: string) => void }

// A text box with suggestions, following the ARIA combobox pattern.
export default function MerchantInput({ id, value, onChange, onPick }: Props) {
  const [open, setOpen] = useState(false), [active, setActive] = useState(-1), [q, setQ] = useState(value)
  useEffect(() => { const t = setTimeout(() => setQ(value.trim()), 200); return () => clearTimeout(t) }, [value])
  const { data = [] } = useQuery(['merchants', q], () => offers.merchants(q), { enabled: open, keepPreviousData: true, staleTime: 60000 })
  const pick = (name: string) => { onPick(name); setOpen(false); setActive(-1) }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); if (data.length) setActive(a => (a + (e.key === 'ArrowDown' ? 1 : a < 0 ? 0 : -1) + data.length) % data.length) }
    else if (e.key === 'Enter' && open && data[active]) { e.preventDefault(); pick(data[active].name) }
    else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false) }
  }
  const show = open && data.length > 0
  return (
    <div className='relative' onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <input id={id} role='combobox' aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete='list' aria-activedescendant={show && active >= 0 ? `${id}-${active}` : undefined} autoComplete='off' className='field' placeholder='Keells, Hilton, Abans' value={value}
        onChange={e => { onChange(e.target.value); setOpen(true); setActive(-1) }} onFocus={() => setOpen(true)} onKeyDown={key} />
      {show && <ul id={`${id}-list`} role='listbox' aria-label='Shops' className='panel absolute z-20 mt-1 max-h-72 w-full overflow-y-auto py-1 text-brandBlack shadow-lg'>
        {data.map((m, i) => <li key={m.key} id={`${id}-${i}`} role='option' aria-selected={i === active} onMouseDown={e => { e.preventDefault(); pick(m.name) }} onMouseEnter={() => setActive(i)} className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-sm ${i === active ? 'bg-brandGreen/10' : ''}`}><span className='truncate font-medium'>{m.name}</span><span className='shrink-0 text-xs text-gray-600'>{m.banks} bank{m.banks === 1 ? '' : 's'}</span></li>)}
      </ul>}
    </div>
  )
}
