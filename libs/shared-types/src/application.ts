import type { Environment } from './environment.js'

export type Application = {
  id: string
  tenantId: string
  name: string
  environments: Environment[]
  createdAt: Date
  modifiedAt: Date
}
