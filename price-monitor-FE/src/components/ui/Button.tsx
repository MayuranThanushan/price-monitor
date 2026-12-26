import React from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

export type ButtonVariant = 'primary' | 'dark' | 'danger' | 'outline' | 'subtle' | 'icon'
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  leftIcon?: React.ReactNode
  to?: string
}

const base = 'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-tile font-bold transition-[background-color,border-color,transform] active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100'
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-fill text-white hover:brightness-90',
  dark: 'bg-ink text-page hover:opacity-90',
  danger: 'border border-line bg-surface text-bad hover:border-bad',
  outline: 'border border-line bg-surface text-ink hover:border-ink',
  subtle: 'bg-sunk text-ink hover:brightness-95',
  icon: 'h-11 w-11 rounded-full !p-0 text-muted hover:bg-sunk hover:text-ink'
}
const sizes = { sm: 'min-h-[40px] px-3.5 text-[13px]', md: 'min-h-[46px] px-5 text-sm', lg: 'min-h-[54px] px-7 text-base' }

export default function Button({ variant = 'primary', size = 'md', loading, leftIcon, className = '', children, to, disabled, type = 'button', ...rest }: ButtonProps) {
  const cls = `${base} ${variants[variant]} ${variant === 'icon' ? '' : sizes[size]} ${className}`
  const content = <>{loading ? <Loader2 className='h-4 w-4 animate-spin' aria-hidden /> : leftIcon}{children}</>
  if (to) return <Link to={to} className={cls}>{content}</Link>
  return <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>{content}</button>
}
