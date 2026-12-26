import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { offers } from '../../api'
import MerchantInput from './MerchantInput'
import Button from '../ui/Button'
import Dialog from '../ui/Dialog'
import { ShopLogo } from '../ui/Bits'

export const askUrl = (merchant: string, amount = '') => `/compare?${new URLSearchParams({ merchant: merchant.trim(), ...(amount ? { amount } : {}) })}`

// The one question the product answers. Used on Today, and from any page through the menu bar.
export function AskForm({ id, onDone, autoFocus, night }: { id: string; onDone?: () => void; autoFocus?: boolean; night?: boolean }) {
  const nav = useNavigate(), [shop, setShop] = useState(''), [amount, setAmount] = useState('')
  const go = (m = shop) => { if (m.trim()) { nav(askUrl(m, amount)); onDone?.() } }
  const label = `mb-1.5 block text-sm font-semibold ${night ? 'text-white' : ''}`
  return (
    <form onSubmit={e => { e.preventDefault(); go() }} className={`grid gap-3 ${night ? 'sm:grid-cols-[1fr_150px_auto] sm:items-end' : ''}`}>
      <div><label htmlFor={id} className={label}>Shop, restaurant or hotel</label><MerchantInput id={id} big value={shop} onChange={setShop} onPick={m => { setShop(m); if (!night) go(m) }} autoFocus={autoFocus} /></div>
      <label className='block'><span className={label}>Bill in Rs.</span><input className='field min-h-[54px] text-lg font-semibold' inputMode='numeric' value={amount} onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} placeholder='Optional' /></label>
      <Button type='submit' size='lg' className={night ? '!bg-leaf !text-night' : ''}>Find my card</Button>
    </form>
  )
}

export function AskDialog({ onClose }: { onClose: () => void }) {
  const nav = useNavigate(), { data: home } = useQuery(['home'], offers.home), { data: popular = [] } = useQuery(['merchants', 'mine', ''], () => offers.merchants(''))
  const quick = home?.shops.length ? home.shops : popular.slice(0, 8)
  return (
    <Dialog title='Which card should I use?' onClose={onClose} tall>
      <AskForm id='ask-shop' autoFocus onDone={onClose} />
      {quick.length > 0 && <><h3 className='mb-2 mt-7 text-sm font-bold'>{home?.shops.length ? 'Your shops' : 'Popular shops'}</h3>
        <ul className='grid grid-cols-4 gap-2 sm:grid-cols-4'>{quick.slice(0, 8).map(s => <li key={s.key}><button type='button' onClick={() => { nav(askUrl(s.name)); onClose() }} className='flex w-full flex-col items-center gap-1.5 rounded-tile p-2 text-center text-xs font-semibold hover:bg-sunk'><ShopLogo src={s.logo} name={s.name} /><span className='line-clamp-2'>{s.name}</span></button></li>)}</ul></>}
    </Dialog>
  )
}

// Opens from the ?ask=1 address too, so a home-screen shortcut lands straight on the question.
export function useAsk() {
  const [params, set] = useSearchParams(), [open, setOpen] = useState(false), wanted = params.get('ask') === '1'
  useEffect(() => { if (wanted) { setOpen(true); const p = new URLSearchParams(params); p.delete('ask'); set(p, { replace: true }) } }, [wanted])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !(e.target as HTMLElement).closest('input, textarea, select, dialog')) { e.preventDefault(); setOpen(true) } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return [open, setOpen] as const
}
