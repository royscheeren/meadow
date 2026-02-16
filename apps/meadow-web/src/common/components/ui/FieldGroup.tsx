import { Label } from './Label.js'
import type { ReactNode } from 'react'

type FieldGroupProps = {
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}

export function FieldGroup({ label, required, error, children }: FieldGroupProps) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      <div className="mt-1">{children}</div>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  )
}
