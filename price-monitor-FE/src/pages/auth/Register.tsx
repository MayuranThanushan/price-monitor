import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { auth } from '../../api'
import { errorText } from '../../api/axiosClient'
import { useAuthStore } from '../../context/AuthStore'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Bits'
import { keptCards } from '../../components/offers/CardPicker'
import AuthLayout from './AuthLayout'

export default function Register() {
  const setAuth = useAuthStore(s => s.setAuth), nav = useNavigate(), [f, setF] = useState({ name: '', email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const r = await auth.register(f); setAuth(r.token, r.user); nav('/welcome') } catch (x) { setErr(errorText(x)); setBusy(false) }
  }
  return (
    <AuthLayout title='Create your account' intro={keptCards().length ? 'The cards you picked will be added next.' : 'Then add your cards and see every offer you can use.'}>
      <form onSubmit={submit} className='space-y-5'>
        <Field label='Name'><input required maxLength={80} autoComplete='name' className='field' value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label='Email'><input type='email' required autoComplete='email' className='field' value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        <Field label='Password' hint='8 characters or more.'><input type='password' required minLength={8} autoComplete='new-password' className='field' value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
        {err && <p role='alert' className='text-sm text-bad'>{err}</p>}
        <Button type='submit' loading={busy} className='w-full'>Create account</Button>
      </form>
      <p className='mt-6 text-sm text-muted'>Already have an account? <Link to='/login' className='link'>Sign in</Link></p>
    </AuthLayout>
  )
}
