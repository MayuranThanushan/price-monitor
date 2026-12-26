import Button from '../components/ui/Button'

export default function NotFound() {
  return <main className='flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center'><h1 className='text-3xl font-bold'>Page not found</h1><p className='text-gray-600'>The address may be old or mistyped.</p><Button to='/dashboard'>Go to home</Button></main>
}
