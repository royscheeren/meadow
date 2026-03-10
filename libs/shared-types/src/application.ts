import type { Environment } from './environment'

export type Application = {
  id: string
  tenantId: string
  name: string
  environments: Environment[]
  createdAt: Date
  modifiedAt: Date
}
