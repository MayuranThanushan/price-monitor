import React, { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { auth } from '../../api'
import { errorText } from '../../api/axiosClient'
import { useAuthStore } from '../../context/AuthStore'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Bits'
import AuthLayout from './AuthLayout'

export default function Login() {
  const { token, setAuth } = useAuthStore(), nav = useNavigate(), from = (useLocation().state as { from?: string } | null)?.from || '/dashboard'
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [forgot, setForgot] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [msg, setMsg] = useState('')
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setMsg(''); setBusy(true)
    try {
      if (forgot) setMsg((await auth.forgot(email)).message)
      else { const r = await auth.login({ email, password }); setAuth(r.token, r.user); nav(from, { replace: true }) }
    } catch (x) { setErr(errorText(x)) } finally { setBusy(false) }
  }
  if (token && !busy) return <Navigate to={from} replace />
  return (
    <AuthLayout title={forgot ? 'Reset your password' : 'Welcome back'} intro={forgot ? 'Enter your email and we will send you a link.' : 'Find the card that saves you the most, and the best day to use it.'}>
      <form onSubmit={submit} className='space-y-5'>
        <Field label='Email'><input type='email' required autoComplete='email' className='field' value={email} onChange={e => setEmail(e.target.value)} /></Field>
        {!forgot && <Field label='Password'><input type='password' required autoComplete='current-password' className='field' value={password} onChange={e => setPassword(e.target.value)} /></Field>}
        {err && <p role='alert' className='text-sm text-red-700'>{err}</p>}
        {msg && <p role='status' className='text-sm text-brandGreen-text'>{msg}</p>}
        <Button type='submit' loading={busy} leftIcon={forgot ? undefined : <LogIn className='h-4 w-4' />} className='w-full'>{forgot ? 'Send reset link' : 'Sign in'}</Button>
        <button type='button' className='min-h-[38px] text-sm font-medium text-brandGreen-text hover:underline' onClick={() => { setForgot(!forgot); setErr(''); setMsg('') }}>{forgot ? 'Back to sign in' : 'Forgot password?'}</button>
      </form>
      {!forgot && <p className='mt-6 text-sm text-gray-600'>New here? <Link to='/register'>Create an account</Link></p>}
    </AuthLayout>
  )
}
