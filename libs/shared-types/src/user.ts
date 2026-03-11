export type TenantStatus = 'pending' | 'approved' | 'rejected' | 'suspended' | 'archived'
export type TenantType = 'admin' | 'tenant'
export type EndUserStatus = 'active' | 'blocked'
export type ServiceName = 'harbour' | 'gatehouse' | 'wallet'
export type ServiceApiKeyStatus = 'active' | 'rotating' | 'revoked'
export type EntitlementEffect = 'allow' | 'deny'
export type EntitlementStatus = 'active' | 'inactive'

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

export type ServiceApiKey = {
  id: string
  serviceName: ServiceName
  environment: string
  keyPrefix: string
  status: ServiceApiKeyStatus
  expiresAt: Date | null
  lastUsedAt: Date | null
  createdAt: Date
  rotatedAt: Date | null
  metadata: Record<string, unknown> | null
}

export type TenantEntitlement = {
  id: string
  tenantId: string
  serviceName: ServiceName
  productCode: string
  action: string | null
  effect: EntitlementEffect
  status: EntitlementStatus
  startsAt: Date | null
  expiresAt: Date | null
  metadata: Record<string, unknown> | null
  createdAt: Date
  modifiedAt: Date
}

export type AuthzDecision = {
  allow: boolean
  reason: string
  entitlements: string[]
  cacheTtlSeconds: number
  staleTtlSeconds: number
  policyVersion: string
}
