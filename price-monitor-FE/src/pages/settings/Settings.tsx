import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BellRing, CheckCircle2, Download, Plus, RotateCw, Trash2 } from 'lucide-react'
import type { Account, Channel } from '../../types'
import { auth, notifications, offers } from '../../api'
import { useAction, useCatalog } from '../../hooks/useData'
import { useAuthStore } from '../../context/AuthStore'
import PageContainer from '../../components/ui/PageContainer'
import Dialog from '../../components/ui/Dialog'
import Button from '../../components/ui/Button'
import { canInstall, currentDevice, disablePush, enablePush, install, installed, isIos, onInstallChange, pushSupported } from '../../utils/device'
import { getTheme, setTheme, type Theme } from '../../utils/theme'
import { Chip, Field, Segmented } from '../../components/ui/Bits'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'
import { CHANNEL } from '../../utils/format'

function Panel({ id, title, description, children }: { id?: string; title: string; description?: string; children: React.ReactNode }) {
  return <section id={id} className='grid scroll-mt-20 gap-4 border-b border-line py-8 first:pt-0 last:border-0 lg:grid-cols-[260px_1fr] lg:gap-10'><div><h2 className='text-lg font-extrabold tracking-tight'>{title}</h2>{description && <p className='mt-1 text-sm text-muted'>{description}</p>}</div><div className='panel min-w-0 p-5'>{children}</div></section>
}

function Profile({ me }: { me: Account }) {
  const setAuth = useAuthStore(s => s.setAuth), [f, setF] = useState({ name: me.name || '', email: me.email, password: '', currentPassword: '' })
  const sensitive = f.email !== me.email || !!f.password
  const save = useAction(auth.update, { done: 'Profile saved', refresh: ['me'], after: r => { setAuth(r.token, r.user); setF(x => ({ ...x, password: '', currentPassword: '' })) } })
  return (
    <form className='grid gap-4 sm:grid-cols-2' onSubmit={e => { e.preventDefault(); save.mutate({ name: f.name, email: f.email, ...(sensitive ? { currentPassword: f.currentPassword } : {}), ...(f.password ? { password: f.password } : {}) }) }}>
      <Field label='Name'><input className='field' autoComplete='name' maxLength={80} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
      <Field label='Email'><input className='field' type='email' required autoComplete='email' value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
      <Field label='New password' hint='Leave empty to keep the current one.'><input className='field' type='password' minLength={8} autoComplete='new-password' value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
      {sensitive && <Field label='Current password'><input className='field' type='password' required autoComplete='current-password' value={f.currentPassword} onChange={e => setF({ ...f, currentPassword: e.target.value })} /></Field>}
      <div className='sm:col-span-2'><Button type='submit' loading={save.isLoading}>Save profile</Button></div>
    </form>
  )
}

// Free notifications through the browser. Each phone or computer is switched on by itself.
function PhoneNotes({ st }: { st: Awaited<ReturnType<typeof notifications.status>> }) {
  const [here, setHere] = useState<boolean | null>(null), look = () => { currentDevice().then(d => setHere(!!d)).catch(() => setHere(false)) }
  useEffect(look, [])
  const R = ['me', 'notifications'], on = useAction((_: void) => enablePush(), { done: 'Notifications are on', refresh: R, after: look }), off = useAction((_: void) => disablePush(), { done: 'Notifications are off on this device', refresh: R, after: look })
  const test = useAction((_: void) => notifications.test('push'), { done: 'Test sent' }), active = here && st.devices > 0
  return (
    <div className='flex flex-wrap items-center gap-4 rounded-tile bg-soft p-4'>
      <BellRing className='h-6 w-6 text-accent' aria-hidden />
      <div className='min-w-[180px] flex-1'><div className='font-bold'>Notifications on this device</div><div className='text-sm text-muted'>{!pushSupported() ? (isIos && !installed() ? 'On iPhone, first use Share, then Add to Home Screen, and open the app from there.' : 'This browser cannot show them. They need a secure (https) address and a current browser.') : active ? `On. ${st.devices} device${st.devices === 1 ? '' : 's'} in total.` : 'Free. Reminders, price drops, and new offers at your shops.'}</div></div>
      {pushSupported() && here !== null && (active ? <div className='flex gap-2'><Button variant='outline' size='sm' loading={test.isLoading} onClick={() => test.mutate()}>Send a test</Button><Button variant='outline' size='sm' loading={off.isLoading} onClick={() => off.mutate()}>Turn off</Button></div> : <Button loading={on.isLoading} onClick={() => on.mutate()}>Turn on</Button>)}
    </div>
  )
}

function Look() {
  const [theme, set] = useState<Theme>(getTheme()), [ready, setReady] = useState(canInstall())
  useEffect(() => onInstallChange(() => setReady(canInstall())), [])
  return (
    <div className='flex flex-wrap items-center justify-between gap-4'>
      <Segmented label='Colours' value={theme} options={[['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark']]} onChange={t => { setTheme(t); set(t) }} />
      {ready ? <Button variant='outline' leftIcon={<Download className='h-4 w-4' />} onClick={() => install()}>Install the app</Button> : <span className='text-sm text-muted'>{installed() ? 'Installed on this device' : isIos ? 'To install: Share, then Add to Home Screen' : "To install, use your browser's menu"}</span>}
    </div>
  )
}

function Reminders({ me }: { me: Account }) {
  const { data: st } = useQuery(['notifications'], notifications.status)
  const [phone, setPhone] = useState(''), [code, setCode] = useState(''), [sent, setSent] = useState(false)
  const REFRESH = ['me', 'notifications']
  const save = useAction((notify: Partial<Account['notify']>) => auth.update({ notify }), { done: 'Saved', refresh: REFRESH })
  const start = useAction((via: Channel) => notifications.startPhone(phone, via), { done: 'Code sent', after: () => setSent(true) })
  const verify = useAction((c: string) => notifications.verifyPhone(c), { done: 'Number confirmed', refresh: REFRESH, after: () => { setSent(false); setCode(''); setPhone('') } })
  const drop = useAction((_: void) => notifications.removePhone(), { done: 'Number removed', refresh: REFRESH }), test = useAction((c: Channel) => notifications.test(c), { done: 'Test sent' })
  if (!st) return <Skeleton rows={2} className='h-12' />
  const { channels } = me.notify, phoneReady = st.channels.sms || st.channels.whatsapp
  return (
    <div className='space-y-6'>
      <PhoneNotes st={st} />
      <ul className='divide-y divide-line'>{(Object.keys(CHANNEL) as Channel[]).filter(c => c !== 'push').map(c => {
        const ready = st.channels[c], ok = ready && (c === 'email' || me.phoneVerified), on = ok && channels.includes(c)
        return <li key={c} className='flex flex-wrap items-center gap-3 py-3 first:pt-0'>
          <label className='flex min-h-[38px] flex-1 items-center gap-3'><input type='checkbox' className='h-5 w-5 accent-[rgb(var(--accent))]' checked={on} disabled={!ok || save.isLoading} onChange={() => save.mutate({ channels: on ? channels.filter(x => x !== c) : [...channels, c] })} />
            <span><span className='block text-sm font-semibold'>{CHANNEL[c]}</span><span className='block text-xs text-muted'>{!ready ? 'Not set up on this server yet' : c === 'email' ? me.email : me.phoneVerified ? `+${me.phone}` : 'Add your number below first'}</span></span></label>
          {ok && <Button variant='outline' size='sm' loading={test.isLoading && test.variables === c} onClick={() => test.mutate(c)}>Send a test</Button>}
        </li> })}</ul>
      {phoneReady && (me.phoneVerified ? <div className='flex items-center justify-between gap-3 rounded-tile bg-sunk px-4 py-2 text-sm'><span className='flex items-center gap-2'><CheckCircle2 className='h-4 w-4 text-accent' aria-hidden />+{me.phone}</span><Button variant='subtle' size='sm' onClick={() => drop.mutate()}>Remove</Button></div>
        : sent ? <form className='flex flex-wrap items-end gap-2' onSubmit={e => { e.preventDefault(); verify.mutate(code) }}><Field label={`Code sent to ${phone}`}><input required inputMode='numeric' autoComplete='one-time-code' pattern='\d{6}' maxLength={6} className='field' value={code} onChange={e => setCode(e.target.value)} /></Field><Button type='submit' loading={verify.isLoading}>Confirm</Button><Button variant='subtle' onClick={() => setSent(false)}>Change number</Button></form>
          : <form className='flex flex-wrap items-end gap-2' onSubmit={e => { e.preventDefault(); start.mutate(st.channels.sms ? 'sms' : 'whatsapp') }}><Field label='Mobile number'><input required type='tel' autoComplete='tel' placeholder='077 123 4567' className='field' value={phone} onChange={e => setPhone(e.target.value)} /></Field><Button type='submit' loading={start.isLoading}>Send code by {st.channels.sms ? 'SMS' : 'WhatsApp'}</Button></form>)}
      <Field label='Send reminders at'><select className='field max-w-[180px]' value={me.notify.hour} onChange={e => save.mutate({ hour: +e.target.value })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{`${h % 12 || 12}:00 ${h < 12 ? 'am' : 'pm'}`}</option>)}</select></Field>
      <div><div className='mb-1.5 text-sm font-medium'>Email summary of new offers for my cards</div><div role='group' aria-label='Email summary' className='flex gap-2'>{(['off', 'daily', 'weekly'] as const).map(d => <Chip key={d} on={me.notify.digest === d} disabled={!st.channels.email} onClick={() => save.mutate({ digest: d })}>{{ off: 'Off', daily: 'Daily', weekly: 'Mondays' }[d]}</Chip>)}</div></div>
    </div>
  )
}

function Sources() {
  const { data = [] } = useQuery(['sources'], offers.sources), { banks } = useCatalog(), blank = { bankId: '', cardType: 'credit' as 'credit' | 'debit', url: '' }, [f, setF] = useState(blank)
  const REFRESH = ['sources', 'offers', 'home', 'catalog']
  const run = useAction((id: string) => offers.runSource(id), { refresh: REFRESH })
  const add = useAction(offers.createSource, { done: 'Page added. Reading it now.', refresh: REFRESH, after: r => { setF(blank); run.mutate(r._id) } }), remove = useAction((id: string) => offers.removeSource(id), { done: 'Page removed', refresh: REFRESH })
  return (
    <div className='space-y-5'>
      {data.length > 0 && <ul className='divide-y divide-line'>{data.map(s => <li key={s._id} className='flex items-center gap-2 py-3 first:pt-0'><div className='min-w-0 flex-1 text-sm'><div className='font-semibold'>{s.bank} {s.cardType}</div><div className='truncate text-xs text-muted'>{s.url || s.urlCredit}</div><div className={`text-xs ${s.lastError ? 'text-bad' : 'text-muted'}`}>{s.lastError || (s.lastRunAt ? `${s.lastCount} offers found` : 'Not read yet')}</div></div><Button variant='icon' aria-label={`Read ${s.bank} page now`} disabled={run.isLoading} onClick={() => run.mutate(s._id)}><RotateCw className={`h-4 w-4 ${run.isLoading && run.variables === s._id ? 'animate-spin' : ''}`} /></Button><Button variant='icon' aria-label={`Remove ${s.bank} page`} onClick={() => remove.mutate(s._id)}><Trash2 className='h-4 w-4' /></Button></li>)}</ul>}
      <form className='grid gap-3 sm:grid-cols-2' onSubmit={e => { e.preventDefault(); add.mutate({ ...f, bank: banks.find(b => b.id === f.bankId)?.name }) }}>
        <Field label='Bank'><select required className='field' value={f.bankId} onChange={e => setF({ ...f, bankId: e.target.value })}><option value='' disabled>Choose a bank</option>{banks.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
        <Field label='Card type'><select className='field' value={f.cardType} onChange={e => setF({ ...f, cardType: e.target.value as 'credit' })}><option value='credit'>Credit</option><option value='debit'>Debit</option></select></Field>
        <div className='sm:col-span-2'><Field label='Page address'><input required type='url' placeholder='https://' className='field' value={f.url} onChange={e => setF({ ...f, url: e.target.value })} /></Field></div>
        <div><Button type='submit' variant='outline' loading={add.isLoading} leftIcon={<Plus className='h-4 w-4' />}>Add page</Button></div>
      </form>
    </div>
  )
}

function DeleteAccount() {
  const [open, setOpen] = useState(false), [password, setPassword] = useState(''), clear = useAuthStore(s => s.clearAuth)
  const remove = useAction((p: string) => auth.remove(p), { done: 'Account deleted', after: () => { currentDevice().then(d => d?.unsubscribe()).catch(() => {}).finally(() => { clear(); location.assign('/') }) } })
  return <><Button variant='danger' onClick={() => setOpen(true)}>Delete account</Button>
    {open && <Dialog title='Delete your account?' onClose={() => setOpen(false)}><form className='space-y-4' onSubmit={e => { e.preventDefault(); remove.mutate(password) }}><p className='text-sm text-ink'>Your cards, reminders, savings and trackers will be deleted. This cannot be undone.</p><Field label='Your password'><input type='password' required autoComplete='current-password' className='field' value={password} onChange={e => setPassword(e.target.value)} /></Field><div className='flex justify-end gap-2'><Button variant='outline' onClick={() => setOpen(false)}>Keep account</Button><Button type='submit' variant='danger' loading={remove.isLoading}>Delete account</Button></div></form></Dialog>}</>
}

export default function SettingsPage() {
  const { data: me, isLoading, isError, error, refetch } = useQuery(['me'], auth.me)
  // Links such as /settings#reminders arrive before the page has its data.
  useEffect(() => { if (me && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView() }, [!!me])
  return (
    <PageContainer title='Settings'>
      {isLoading && <Skeleton />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {me && <div>
        <Panel id='reminders' title='Reminders' description='How and when we tell you about an offer.'><Reminders me={me} /></Panel>
        <Panel title='App'><Look /></Panel>
        <Panel title='Profile'><Profile me={me} /></Panel>
        <Panel title='Extra offer pages' description="Add a page we don't read. Results are a best guess and only you see them."><Sources /></Panel>
        <Panel title='Delete account'><DeleteAccount /></Panel>
      </div>}
    </PageContainer>
  )
}
