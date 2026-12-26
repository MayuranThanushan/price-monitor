import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Key, Pencil, Trash2 } from 'lucide-react'
import { admin, type AdminUser } from '../../api'
import { useAction } from '../../hooks/useData'
import { useAuthStore } from '../../context/AuthStore'
import PageContainer from '../../components/ui/PageContainer'
import Dialog from '../../components/ui/Dialog'
import Button from '../../components/ui/Button'
import { Field } from '../../components/ui/Bits'
import { ErrorState, Skeleton } from '../../components/ui/StateBlock'

function EditUser({ user, self, onClose }: { user: AdminUser; self: boolean; onClose: () => void }) {
  const [f, setF] = useState({ name: user.name || '', email: user.email, role: user.role })
  const save = useAction((p: typeof f) => admin.updateUser(user._id, p), { done: 'User saved', refresh: ['admin-users'], after: onClose })
  return <Dialog title='Edit user' onClose={onClose}><form className='space-y-4' onSubmit={e => { e.preventDefault(); save.mutate(f) }}>
    <Field label='Name'><input className='field' value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
    <Field label='Email'><input type='email' required className='field' value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
    <Field label='Role' hint={self ? 'You cannot change your own role.' : undefined}><select disabled={self} className='field' value={f.role} onChange={e => setF({ ...f, role: e.target.value as 'user' })}><option value='user'>Customer</option><option value='admin'>Admin</option></select></Field>
    <Button type='submit' className='w-full' loading={save.isLoading}>Save</Button></form></Dialog>
}

export default function UserManagement() {
  const { data, isLoading, isError, error, refetch } = useQuery(['admin-users'], admin.users), me = useAuthStore(s => s.user)
  const [editing, setEditing] = useState<AdminUser | null>(null), [ask, setAsk] = useState<{ user: AdminUser; act: 'reset' | 'delete' } | null>(null)
  const reset = useAction((id: string) => admin.resetPassword(id), { done: 'Temporary password emailed', after: () => setAsk(null) }), remove = useAction((id: string) => admin.deleteUser(id), { done: 'User deleted', refresh: ['admin-users'], after: () => setAsk(null) })
  return (
    <PageContainer title='Users'>
      {isLoading && <Skeleton />}
      {isError && <ErrorState error={error} retry={refetch} />}
      {data && <div className='panel overflow-x-auto'><table className='w-full text-left text-sm'>
        <thead className='border-b border-gray-200 text-xs text-gray-600'><tr>{['Name', 'Email', 'Role', 'Joined'].map(h => <th key={h} scope='col' className='px-4 py-3 font-semibold'>{h}</th>)}<th scope='col'><span className='sr-only'>Actions</span></th></tr></thead>
        <tbody className='divide-y divide-gray-100'>{data.map(u => <tr key={u._id}><td className='px-4 py-2 font-medium'>{u.name || 'No name'}</td><td className='px-4 py-2'>{u.email}</td><td className='px-4 py-2'>{u.role === 'admin' ? 'Admin' : 'Customer'}</td><td className='whitespace-nowrap px-4 py-2 text-gray-700'>{new Date(u.createdAt).toLocaleDateString('en-GB')}</td>
          <td className='whitespace-nowrap px-2 text-right'><Button variant='icon' aria-label={`Edit ${u.email}`} onClick={() => setEditing(u)}><Pencil className='h-4 w-4' /></Button><Button variant='icon' aria-label={`Reset password for ${u.email}`} onClick={() => setAsk({ user: u, act: 'reset' })}><Key className='h-4 w-4' /></Button>{u._id !== me?.id && <Button variant='icon' aria-label={`Delete ${u.email}`} onClick={() => setAsk({ user: u, act: 'delete' })}><Trash2 className='h-4 w-4' /></Button>}</td></tr>)}</tbody></table></div>}
      {editing && <EditUser user={editing} self={editing._id === me?.id} onClose={() => setEditing(null)} />}
      {ask && <Dialog title={ask.act === 'reset' ? 'Reset this password?' : 'Delete this user?'} onClose={() => setAsk(null)}><p className='text-sm text-gray-700'>{ask.act === 'reset' ? `A temporary password will be emailed to ${ask.user.email}, and they will be signed out.` : `${ask.user.email} and all their cards, reminders and trackers will be deleted. This cannot be undone.`}</p><div className='mt-5 flex justify-end gap-2'><Button variant='outline' onClick={() => setAsk(null)}>Cancel</Button><Button variant={ask.act === 'delete' ? 'danger' : 'primary'} loading={reset.isLoading || remove.isLoading} onClick={() => (ask.act === 'reset' ? reset : remove).mutate(ask.user._id)}>{ask.act === 'reset' ? 'Email new password' : 'Delete user'}</Button></div></Dialog>}
    </PageContainer>
  )
}
