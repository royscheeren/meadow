import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../utils/cn.js'

const base = 'inline-flex items-center justify-center rounded-md font-medium transition-colors disabled:opacity-50'

const variants = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  ghost: 'text-muted-foreground hover:text-foreground hover:bg-muted',
  destructive: 'text-destructive border border-destructive/30 hover:bg-destructive/10',
  outline: 'border border-border text-foreground hover:bg-muted',
} as const

const sizes = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
} as const

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  ),
)

Button.displayName = 'Button'
