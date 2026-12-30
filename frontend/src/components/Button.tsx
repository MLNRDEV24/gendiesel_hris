import type { ButtonHTMLAttributes } from 'react'

const base =
  'inline-flex items-center justify-center gap-x-2 rounded-lg border text-sm font-medium ' +
  'focus:outline-hidden focus:ring-2 focus:ring-primary-focus disabled:pointer-events-none disabled:opacity-50'

const variants = {
  primary: 'border-transparent bg-primary text-primary-foreground hover:bg-primary-hover',
  secondary: 'border-layer-line bg-layer text-layer-foreground shadow-2xs hover:bg-layer-hover',
  danger: 'border-layer-line bg-layer text-destructive shadow-2xs hover:bg-layer-hover',
}

const sizes = { sm: 'px-2.5 py-1.5', md: 'px-4 py-2.5' }

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}

export function Button({ variant = 'primary', size = 'md', type = 'button', className = '', ...props }: Props) {
  return <button type={type} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />
}
