import { cn } from '../../utils/cn.js'
import type { LabelHTMLAttributes } from 'react'

type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  required?: boolean
}

export function Label({ required, children, className, ...props }: LabelProps) {
  return (
    <label className={cn('block text-sm font-medium text-foreground', className)} {...props}>
      {children}
      {required && <span className="text-destructive ml-0.5">*</span>}
    </label>
  )
}
