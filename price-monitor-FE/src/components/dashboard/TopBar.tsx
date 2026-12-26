import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, Search } from 'lucide-react'
import NotificationsDropdown from './NotificationsDropdown'
import Button from '../ui/Button'
import { useAuthStore } from '../../context/AuthStore'

export default function TopBar({ onMenu }: { onMenu: () => void }) {
  const { user } = useAuthStore(), nav = useNavigate(), [q, setQ] = useState('')
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (q.trim()) { nav(`/offers?q=${encodeURIComponent(q.trim())}`); setQ('') } }
  return (
    <header className='sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-gray-200 bg-white px-3 sm:gap-4 sm:px-6'>
      <Button variant='icon' aria-label='Open menu' onClick={onMenu} className='lg:hidden'><Menu className='h-5 w-5' /></Button>
      <form role='search' onSubmit={submit} className='relative min-w-0 max-w-xl flex-1'>
        <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500' aria-hidden />
        <input type='search' aria-label='Search offers' placeholder='Search shops and offers' value={q} onChange={e => setQ(e.target.value)} className='field bg-gray-100 pl-9 shadow-none' />
      </form>
      <div className='ml-auto flex items-center gap-2 sm:gap-4'>
        <NotificationsDropdown />
        <Link to='/settings' aria-label='Your account' className='flex items-center gap-3 text-brandBlack'>
          <span aria-hidden className='flex h-10 w-10 items-center justify-center rounded-md bg-brandGreen-text text-sm font-semibold text-white'>{(user?.name || user?.email || '?').charAt(0).toUpperCase()}</span>
          <span className='hidden max-w-[160px] truncate text-sm font-semibold md:block'>{user?.name || user?.email}</span>
        </Link>
      </div>
    </header>
  )
}
