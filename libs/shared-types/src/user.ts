export type TenantStatus = 'pending' | 'approved' | 'rejected'
export type TenantType = 'admin' | 'tenant'
export type EndUserStatus = 'active' | 'blocked'

export type GlobalIdentifier = {
  id: string
  method: string
  namespace: string | null
  chainId: string | null
  scopedIdentifier: string
}

export type Tenant = {
  id: string
  name: string
  status: TenantStatus
  type: TenantType
  metadata: Record<string, unknown> | null
  globalIdentifiers: GlobalIdentifier[]
  createdAt: Date
  modifiedAt: Date
}

export type EndUser = {
  id: string
  tenantId: string
  environmentId: string
  status: EndUserStatus
  metadata: Record<string, unknown> | null
  globalIdentifiers: GlobalIdentifier[]
  createdAt: Date
  modifiedAt: Date
}
