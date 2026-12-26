import React from 'react'
import { Link } from 'react-router-dom'

export default function StatCard({ label, value, to }: { label: string; value: React.ReactNode; to?: string }) {
  const body = <><div className='text-sm font-medium text-gray-600'>{label}</div><div className='mt-1 text-2xl font-semibold text-brandBlack'>{typeof value === 'number' ? value.toLocaleString('en-US') : value}</div></>
  return to ? <Link to={to} className='panel block p-4 transition hover:border-brandGreen'>{body}</Link> : <div className='panel p-4'>{body}</div>
}
