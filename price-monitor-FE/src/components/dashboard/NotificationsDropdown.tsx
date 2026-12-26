import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, Check } from 'lucide-react'
import Button from '../ui/Button'
import { alerts } from '../../api'
import { useAction } from '../../hooks/useData'
import { rs } from '../../utils/format'

const ago = (iso: string) => { const m = Math.max(1, Math.floor((Date.now() - +new Date(iso)) / 60000)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago` }

export default function NotificationsDropdown() {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null)
  const { data: list = [] } = useQuery(['alerts', 'unread'], () => alerts.list(true), { refetchInterval: 120000 })
  const read = useAction(alerts.read, { refresh: ['alerts'] }), all = useAction((_: void) => alerts.readAll(), { refresh: ['alerts'] })
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', away); document.addEventListener('keydown', away)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', away) }
  }, [open])
  return (
    <div className='relative' ref={box}>
      <Button variant='icon' aria-expanded={open} aria-label={list.length ? `Price alerts, ${list.length} unread` : 'Price alerts'} onClick={() => setOpen(o => !o)} className='relative'>
        <Bell className='h-5 w-5' />
        {list.length > 0 && <span className='absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white'>{list.length > 99 ? '99+' : list.length}</span>}
      </Button>
      {open && (
        <div className='panel animate-fade-in absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-1.5rem))] shadow-lg'>
          <div className='flex items-center justify-between border-b border-gray-200 py-1 pl-4 pr-2'>
            <span className='text-sm font-semibold'>Price alerts</span>
            {list.length > 0 && <button type='button' disabled={all.isLoading} onClick={() => all.mutate()} className='min-h-[38px] px-2 text-xs font-semibold text-brandGreen-text hover:underline'>Mark all read</button>}
          </div>
          <ul className='max-h-72 divide-y divide-gray-100 overflow-y-auto'>
            {list.slice(0, 20).map(n => (
              <li key={n._id} className='flex gap-2 px-4 py-3 text-sm'>
                <div className='min-w-0 flex-1'>
                  <div className='truncate font-medium'>{n.productTitle}</div>
                  <div className='text-xs text-gray-600'>{n.type === 'drop' && n.oldPrice != null ? `Down from ${rs(n.oldPrice)} to ${rs(n.newPrice)}` : `Now ${rs(n.newPrice)}, below your target`}</div>
                  <div className='text-xs text-gray-500'>{ago(n.createdAt)}</div>
                </div>
                <Button variant='icon' aria-label={`Mark ${n.productTitle} as read`} onClick={() => read.mutate(n._id)}><Check className='h-4 w-4' /></Button>
              </li>))}
            {!list.length && <li className='px-4 py-6 text-center text-sm text-gray-600'>No new price alerts</li>}
          </ul>
          <Link to='/alerts' onClick={() => setOpen(false)} className='block border-t border-gray-200 px-4 py-3 text-center text-sm'>See all price alerts</Link>
        </div>)}
    </div>
  )
}
