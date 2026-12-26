import React, { useEffect } from 'react'
import loginBg from '../../assets/login-bg.png'

export default function AuthLayout({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  useEffect(() => { document.title = `${title} | Price Monitor` }, [title])
  return (
    <div className='grid min-h-dvh w-full md:grid-cols-2'>
      <div className='hidden items-center justify-center bg-green-100 p-12 md:flex lg:p-24'><img src={loginBg} alt='' className='max-h-full max-w-full' /></div>
      <main className='flex items-center justify-center bg-white px-6 py-10 md:px-12'>
        <div className='w-full max-w-md'>
          <div className='mb-8 text-2xl font-extrabold tracking-tight'>Price<span className='text-brandGreen-text'>Monitor</span></div>
          <h1 className='text-3xl font-extrabold tracking-tight sm:text-4xl'>{title}</h1>
          <p className='mb-8 mt-3 text-base text-gray-600'>{intro}</p>
          {children}
        </div>
      </main>
    </div>
  )
}
