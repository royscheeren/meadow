import { forwardRef, type SelectHTMLAttributes } from 'react'
import { cn } from '../../utils/cn.js'

const base = 'w-full rounded-md border border-input bg-input text-foreground px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  error?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ error, className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(base, error && 'border-destructive', className)}
      {...props}
    >
      {children}
    </select>
  ),
)

Select.displayName = 'Select'
