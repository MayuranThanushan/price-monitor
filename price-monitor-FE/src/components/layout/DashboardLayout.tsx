import { Suspense, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Sidebar from './Sidebar'
import TopBar from '../dashboard/TopBar'
import OfferDrawer from '../offers/OfferDrawer'
import { Skeleton } from '../ui/StateBlock'
import api from '../../api/axiosClient'

export default function DashboardLayout() {
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const health = useQuery(['health'], () => api.get('/health').then(() => true), { refetchInterval: 60000, retry: 1 })
  useEffect(() => { setMenu(false); window.scrollTo(0, 0) }, [pathname])
  return (
    <div className='min-h-dvh bg-gray-50'>
      <a href='#main' className='sr-only z-[70] rounded bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4'>Skip to content</a>
      <Sidebar open={menu} onClose={() => setMenu(false)} online={!health.isError} />
      <div className='flex min-h-dvh flex-col lg:ml-60'>
        <TopBar onMenu={() => setMenu(true)} />
        <main id='main' tabIndex={-1} className='flex-1 focus:outline-none'>
          <Suspense fallback={<div className='p-6'><Skeleton /></div>}><Outlet /></Suspense>
        </main>
      </div>
      <OfferDrawer />
    </div>
  )
}
