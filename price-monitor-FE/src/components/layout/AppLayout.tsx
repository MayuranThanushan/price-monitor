import React, { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, CalendarDays, Code2, Database, Download, Home, LogOut, Search, Settings, Tag, TrendingDown, Users, Wallet, WifiOff, type LucideIcon } from 'lucide-react'
import { alerts } from '../../api'
import { useNet } from '../../api/axiosClient'
import { useAuthStore } from '../../context/AuthStore'
import { canInstall, forgetDevice, install, onInstallChange } from '../../utils/device'
import OfferDrawer from '../offers/OfferDrawer'
import { AskDialog, useAsk } from '../offers/Ask'
import { Skeleton } from '../ui/StateBlock'
import Logo from '../ui/Logo'
import { SECTIONS } from './sections'

type Item = { to: string; label: string; icon: LucideIcon; also: string[] }
const paths = (k: keyof typeof SECTIONS) => SECTIONS[k].map(([to]) => to)
const NAV: Item[] = [
  { to: '/dashboard', label: 'Today', icon: Home, also: [] },
  { to: '/offers', label: 'Offers', icon: Tag, also: [] },
  { to: '/calendar', label: 'Plan', icon: CalendarDays, also: paths('plan') },
  { to: '/cards', label: 'Wallet', icon: Wallet, also: paths('wallet') },
  { to: '/trackers', label: 'Prices', icon: TrendingDown, also: paths('prices') }
]
const isOn = (n: Item, path: string) => [n.to, ...n.also].some(p => path === p || path.startsWith(`${p}/`))

function AccountMenu({ unread }: { unread: number }) {
  const { user, clearAuth } = useAuthStore(), { pathname } = useLocation()
  const [open, setOpen] = useState(false), [ready, setReady] = useState(canInstall()), box = useRef<HTMLDivElement>(null)
  useEffect(() => onInstallChange(() => setReady(canInstall())), [])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', away); document.addEventListener('keydown', away)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', away) }
  }, [open])
  const leave = async () => { await Promise.race([forgetDevice(), new Promise(r => setTimeout(r, 3000))]); clearAuth(); location.assign('/') }
  const row = 'flex min-h-[44px] w-full items-center gap-3 rounded-tile px-3 text-sm font-semibold hover:bg-sunk'
  const link = (to: string, label: string, Icon: LucideIcon, extra?: React.ReactNode, cls = '') => <li className={cls}><Link to={to} className={row}><Icon className='h-[18px] w-[18px] text-muted' aria-hidden />{label}{extra}</Link></li>
  return (
    <div className='relative' ref={box}>
      <button type='button' aria-expanded={open} aria-label='Account menu' onClick={() => setOpen(o => !o)} className='flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-sm font-extrabold text-white hover:bg-white/25'>{(user?.name || user?.email || '?').charAt(0).toUpperCase()}</button>
      {open && <div className='animate-fade-in absolute right-0 z-40 mt-2 w-64 rounded-panel border border-line bg-surface p-1.5 text-ink shadow-2xl'>
        <div className='truncate px-3 pb-2 pt-2 text-sm font-extrabold'>{user?.name || user?.email}</div>
        <ul>
          {link('/trackers', 'Shop prices', TrendingDown, undefined, 'md:hidden')}
          {link('/alerts', 'Price drops', Bell, unread > 0 && <span className='ml-auto rounded-full bg-fill px-2 text-xs font-bold text-white'>{unread}</span>)}
          {link('/settings', 'Settings', Settings)}
          {ready && <li><button type='button' onClick={() => { setOpen(false); install() }} className={row}><Download className='h-[18px] w-[18px] text-muted' aria-hidden />Install the app</button></li>}
        </ul>
        {user?.role === 'admin' && <ul className='mt-1.5 border-t border-line pt-1.5'>{link('/admin/banks', 'Bank sources', Database)}{link('/admin/users', 'Users', Users)}{link('/api-docs', 'API', Code2)}</ul>}
        <div className='mt-1.5 border-t border-line pt-1.5'><button type='button' onClick={leave} className={row}><LogOut className='h-[18px] w-[18px] text-muted' aria-hidden />Sign out</button></div>
      </div>}
    </div>
  )
}

export default function AppLayout() {
  const { pathname } = useLocation(), offline = useNet(s => s.offline), [asking, setAsking] = useAsk()
  const { data: unread = [] } = useQuery(['alerts', 'unread'], () => alerts.list(true), { refetchInterval: 120000 })
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const tab = (n: Item) => { const on = isOn(n, pathname), Icon = n.icon; return <Link key={n.to} to={n.to} aria-current={on ? 'page' : undefined} className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-bold ${on ? 'text-white' : 'text-white/65'}`}><Icon className={`h-[22px] w-[22px] ${on ? 'text-leaf' : ''}`} aria-hidden />{n.label}</Link> }
  return (
    <div className='flex min-h-dvh flex-col'>
      <a href='#main' className='sr-only z-[70] rounded bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4'>Skip to content</a>
      <header className='on-night sticky top-0 z-30 bg-night pt-[env(safe-area-inset-top)] text-white'>
        <div className='mx-auto flex h-[60px] max-w-[1240px] items-center gap-3 px-4 sm:px-6 md:h-[68px]'>
          <Link to='/dashboard' aria-label='Price Monitor, today' className='mr-auto md:mr-5'><Logo /></Link>
          <nav aria-label='Main' className='mr-auto hidden h-full md:flex'>
            {NAV.map(n => { const on = isOn(n, pathname); return <NavLink key={n.to} to={n.to} aria-current={on ? 'page' : undefined} className={`relative flex items-center px-3 text-sm font-bold lg:px-4 ${on ? 'text-white after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t after:bg-leaf lg:after:inset-x-4' : 'text-white/70 hover:text-white'}`}>{n.label}</NavLink> })}
          </nav>
          <button type='button' onClick={() => setAsking(true)} className='hidden min-h-[42px] items-center gap-2.5 rounded-full bg-white/10 pl-4 pr-3 text-sm font-semibold text-white hover:bg-white/20 md:flex lg:w-64'><Search className='h-4 w-4 text-leaf' aria-hidden />Which card at…<kbd aria-hidden className='ml-auto hidden rounded-md bg-white/10 px-2 py-0.5 font-sans text-xs lg:block'>/</kbd></button>
          <Link to='/alerts' aria-label={unread.length ? `Price drops, ${unread.length} new` : 'Price drops'} className='relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/15'><Bell className='h-5 w-5' aria-hidden />{unread.length > 0 && <span className='absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-leaf px-1 text-[11px] font-extrabold text-night'>{unread.length > 99 ? '99+' : unread.length}</span>}</Link>
          <AccountMenu unread={unread.length} />
        </div>
      </header>
      {offline && <p role='status' className='flex items-center justify-center gap-2 bg-warnsoft px-4 py-2 text-center text-sm font-semibold text-warn'><WifiOff className='h-4 w-4 shrink-0' aria-hidden />No connection. Showing what is saved on this device.</p>}
      <main id='main' tabIndex={-1} className='flex-1 pb-[calc(76px+env(safe-area-inset-bottom))] focus:outline-none md:pb-0'>
        <Suspense fallback={<div className='mx-auto max-w-[1240px] p-6'><Skeleton /></div>}><Outlet /></Suspense>
      </main>
      <nav aria-label='Main' className='on-night fixed inset-x-0 bottom-0 z-30 bg-night pb-[env(safe-area-inset-bottom)] md:hidden'>
        <div className='flex h-[68px] items-stretch px-1'>
          {NAV.slice(0, 2).map(tab)}
          <button type='button' onClick={() => setAsking(true)} className='flex w-[76px] shrink-0 flex-col items-center justify-end gap-1 pb-[9px] text-[11px] font-bold text-white'><span className='-mt-6 flex h-[54px] w-[54px] items-center justify-center rounded-full bg-leaf text-night ring-[5px] ring-night'><Search className='h-6 w-6' strokeWidth={2.6} aria-hidden /></span>Which card</button>
          {NAV.slice(2, 4).map(tab)}
        </div>
      </nav>
      <OfferDrawer />
      {asking && <AskDialog onClose={() => setAsking(false)} />}
    </div>
  )
}
