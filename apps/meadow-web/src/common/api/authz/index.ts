import type { ServiceApiKey, ServiceName, TenantEntitlement } from '@meadow/shared-types'

import { httpDelete, httpGet, httpPatch, httpPost } from '../../http/http'

const get = httpGet(globalThis.fetch)
const post = httpPost(globalThis.fetch)
const patch = httpPatch(globalThis.fetch)
const del = httpDelete(globalThis.fetch)

export type ServiceApiKeyPayload = {
  apiKey: string
  serviceApiKey: ServiceApiKey
}

export type TenantEntitlementInput = {
  serviceName: ServiceName
  productCode: string
  action?: string | null
  effect?: 'allow' | 'deny'
  status?: 'active' | 'inactive'
  startsAt?: string | null
  expiresAt?: string | null
  metadata?: Record<string, unknown> | null
}

export const fetchServiceApiKeys = () => get<ServiceApiKey[]>('/admin/service-keys')

export const createServiceApiKey = (input: {
  serviceName: ServiceName
  environment: string
  expiresAt?: string | null
  metadata?: Record<string, unknown> | null
}) => post<ServiceApiKeyPayload>('/admin/service-keys', { body: input })

export const rotateServiceApiKey = (
  id: string,
  input?: { expiresAt?: string | null; metadata?: Record<string, unknown> | null; gracePeriodSeconds?: number },
) =>
  post<ServiceApiKeyPayload>(`/admin/service-keys/${id}/rotate`, { body: input ?? {} })

export const revokeServiceApiKey = (id: string) =>
  post<ServiceApiKey>(`/admin/service-keys/${id}/revoke`)

export const fetchTenantEntitlements = (tenantId: string) =>
  get<TenantEntitlement[]>(`/admin/tenants/${tenantId}/entitlements`)

export const createTenantEntitlement = (tenantId: string, input: TenantEntitlementInput) =>
  post<TenantEntitlement>(`/admin/tenants/${tenantId}/entitlements`, { body: input })

export const updateTenantEntitlement = (tenantId: string, entitlementId: string, input: Partial<TenantEntitlementInput>) =>
  patch<TenantEntitlement>(`/admin/tenants/${tenantId}/entitlements/${entitlementId}`, { body: input })

export const deleteTenantEntitlement = (tenantId: string, entitlementId: string) =>
  del<TenantEntitlement>(`/admin/tenants/${tenantId}/entitlements/${entitlementId}`)
