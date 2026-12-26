import Button from '../components/ui/Button'

export default function NotFound() {
  return <main className='flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center'><h1 className='display text-4xl'>Page not found</h1><p className='text-muted'>The address may be old or mistyped.</p><Button to='/dashboard'>Go to home</Button></main>
}
