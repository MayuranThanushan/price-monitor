import React from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline' | 'subtle' | 'icon'
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  loading?: boolean
  leftIcon?: React.ReactNode
  to?: string
}

const base = 'inline-flex items-center justify-center gap-2 font-semibold rounded-md transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandGreen-text disabled:opacity-60 disabled:cursor-not-allowed'
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brandGreen-text text-white hover:bg-brandGreen-dark hover:text-white',
  secondary: 'border border-brandGreen-text text-brandGreen-text bg-white hover:bg-brandGreen-text hover:text-white',
  danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-700 hover:text-white',
  outline: 'border border-gray-300 bg-white text-brandBlack hover:border-brandGreen-text hover:text-brandGreen-text',
  subtle: 'bg-gray-100 text-brandBlack hover:bg-gray-200',
  icon: 'text-gray-600 hover:bg-gray-100 hover:text-brandBlack h-10 w-10 shrink-0 !p-0'
}
const sizes = { sm: 'text-xs px-3 min-h-[38px]', md: 'text-sm px-4 min-h-[44px]' }

export default function Button({ variant = 'primary', size = 'md', loading, leftIcon, className = '', children, to, disabled, type = 'button', ...rest }: ButtonProps) {
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${className}`
  const content = <>{loading ? <Loader2 className='h-4 w-4 animate-spin' aria-hidden /> : leftIcon}{children}</>
  if (to) return <Link to={to} className={cls}>{content}</Link>
  return <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>{content}</button>
}
