import { useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Bell, BellRing, CalendarDays, Code2, CreditCard, Database, Home, LogOut, PiggyBank, Scale, Settings, Tag, TrendingDown, Users, X, type LucideIcon } from 'lucide-react'
import { useAuthStore } from '../../context/AuthStore'
import Button from '../ui/Button'
import { HealthBadge } from '../ui/HealthBadge'

type Item = [string, string, LucideIcon]
const GROUPS: { label: string; admin?: boolean; items: Item[] }[] = [
  { label: 'Card offers', items: [['/dashboard', 'Home', Home], ['/compare', 'Best card', Scale], ['/offers', 'Offers', Tag], ['/calendar', 'Calendar', CalendarDays], ['/cards', 'My cards', CreditCard], ['/reminders', 'Reminders', BellRing], ['/savings', 'Savings', PiggyBank]] },
  { label: 'Shop prices', items: [['/trackers', 'Trackers', TrendingDown], ['/alerts', 'Price alerts', Bell]] },
  { label: 'Admin', admin: true, items: [['/admin/banks', 'Bank sources', Database], ['/admin/users', 'Users', Users], ['/api-docs', 'API', Code2]] }
]

export default function Sidebar({ open, onClose, online }: { open: boolean; onClose: () => void; online: boolean }) {
  const { user, clearAuth } = useAuthStore(), nav = useNavigate(), qc = useQueryClient()
  const logout = () => { clearAuth(); qc.clear(); nav('/login') }
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, onClose])
  return (
    <>
      {open && <div aria-hidden onClick={onClose} className='animate-fade-in fixed inset-0 z-40 bg-black/50 lg:hidden' />}
      <aside aria-label='Main menu' className={`fixed left-0 top-0 z-50 flex h-dvh w-64 flex-col bg-brandBlack text-white shadow-lg transition-transform lg:visible lg:w-60 lg:translate-x-0 ${open ? 'translate-x-0' : 'invisible -translate-x-full'}`}>
        <div className='flex items-center justify-between px-6 py-5'>
          <div className='text-xl font-extrabold tracking-tight'>Price<span className='text-brandGreen'>Monitor</span></div>
          <Button variant='icon' aria-label='Close menu' onClick={onClose} className='text-white hover:bg-white/10 hover:text-white lg:hidden'><X className='h-5 w-5' /></Button>
        </div>
        <nav className='flex-1 space-y-5 overflow-y-auto px-2 pb-4'>
          {GROUPS.filter(g => !g.admin || user?.role === 'admin').map(g => (
            <div key={g.label}>
              <div className='px-4 pb-1 text-xs font-medium text-white/60'>{g.label}</div>
              {g.items.map(([to, label, Icon]) => (
                <NavLink key={to} to={to} className={({ isActive }) => `flex min-h-[42px] items-center gap-3 rounded-md px-4 text-sm font-medium transition ${isActive ? 'bg-brandGreen-text text-white hover:text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
                  <Icon className='h-[18px] w-[18px]' aria-hidden />{label}
                </NavLink>))}
            </div>))}
        </nav>
        <div className='border-t border-white/10 px-2 py-3'>
          <NavLink to='/settings' className={({ isActive }) => `flex min-h-[42px] items-center gap-3 rounded-md px-4 text-sm font-medium ${isActive ? 'bg-brandGreen-text text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}><Settings className='h-[18px] w-[18px]' aria-hidden />Settings</NavLink>
          <button type='button' onClick={logout} className='flex min-h-[42px] w-full items-center gap-3 rounded-md px-4 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white'><LogOut className='h-[18px] w-[18px]' aria-hidden />Sign out</button>
          <div className='px-4 pt-2'><HealthBadge ok={online} /></div>
        </div>
      </aside>
    </>
  )
}
