
export function HealthBadge({ ok }: { ok: boolean }) {
  return <span className='inline-flex items-center gap-2 text-xs text-white/80'><span aria-hidden className={`h-2 w-2 rounded-full ${ok ? 'bg-brandGreen' : 'bg-red-500'}`} />{ok ? 'Connected' : 'Server unreachable'}</span>
}
