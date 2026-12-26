import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { auth } from '../../api'
import { errorText } from '../../api/axiosClient'
import { useAuthStore } from '../../context/AuthStore'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Bits'
import AuthLayout from './AuthLayout'

// The token is in the #part of the link, which browsers never send to a server or its logs.
export default function ResetPassword() {
  const [token] = useState(() => location.hash.slice(1)), [password, setPassword] = useState(''), [err, setErr] = useState(token ? '' : 'This link is incomplete. Ask for a new one.'), [busy, setBusy] = useState(false)
  const setAuth = useAuthStore(s => s.setAuth), nav = useNavigate()
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const r = await auth.reset(token, password); setAuth(r.token, r.user); nav('/dashboard', { replace: true }) } catch (x) { setErr(errorText(x)); setBusy(false) }
  }
  return (
    <AuthLayout title='Choose a new password' intro='You will be signed out everywhere else.'>
      <form onSubmit={submit} className='space-y-5'>
        <Field label='New password' hint='8 characters or more.'><input type='password' required minLength={8} autoComplete='new-password' className='field' value={password} onChange={e => setPassword(e.target.value)} /></Field>
        {err && <p role='alert' className='text-sm text-bad'>{err}</p>}
        <Button type='submit' disabled={!token} loading={busy} className='w-full'>Save password</Button>
      </form>
      <p className='mt-6 text-sm'><Link to='/login' className='link'>Back to sign in</Link></p>
    </AuthLayout>
  )
}
