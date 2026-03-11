import { cn } from '../../utils/cn'

const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium'

const variants = {
  pending: 'bg-yellow-500/20 text-yellow-300',
  approved: 'bg-primary/20 text-primary',
  active: 'bg-primary/20 text-primary',
  rejected: 'bg-destructive/20 text-red-400',
  suspended: 'bg-yellow-500/20 text-yellow-300',
  archived: 'bg-muted text-muted-foreground',
  blocked: 'bg-destructive/20 text-red-400',
  rotating: 'bg-yellow-500/20 text-yellow-300',
  revoked: 'bg-destructive/20 text-red-400',
  inactive: 'bg-muted text-muted-foreground',
  allow: 'bg-primary/20 text-primary',
  deny: 'bg-destructive/20 text-red-400',
  neutral: 'bg-muted text-muted-foreground',
  development: 'bg-green-500/20 text-green-400',
  production: 'bg-blue-500/20 text-blue-400',
} as const

type BadgeProps = {
  variant: keyof typeof variants
  children: React.ReactNode
  className?: string
}

export function Badge({ variant, children, className }: BadgeProps) {
  return <span className={cn(base, variants[variant], className)}>{children}</span>
}
