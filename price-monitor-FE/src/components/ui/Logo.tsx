export default function Logo({ night = true }: { night?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap text-[17px] font-extrabold tracking-tight ${night ? 'text-white' : 'text-ink'}`}>
      <svg aria-hidden viewBox='0 0 32 24' className='h-[18px] w-6'><rect x='6' width='26' height='17' rx='3.5' fill={night ? '#fff' : 'currentColor'} opacity='.4' /><rect y='6' width='27' height='18' rx='3.5' fill='#22c55e' /><path d='M7 15.5l4 4 8.5-8.5' fill='none' stroke='#0e0e0e' strokeWidth='2.8' strokeLinecap='round' strokeLinejoin='round' /></svg>
      <span>Price Monitor</span>
    </span>
  )
}
