import { fetchCurrentTenant } from '../api/auth/index.js'
import { fetchServiceApiKeys, fetchTenantEntitlements } from '../api/authz/index.js'
import { fetchApplications } from '../api/applications/index.js'
import { fetchTenants, fetchEndUsers } from '../api/users/index.js'
import { fetchEnvironmentsByApplicationId } from '../api/environments/index.js'

export const queryCurrentTenant = () => ({
  queryKey: ['currentTenant'] as const,
  queryFn: fetchCurrentTenant,
  retry: false,
})

export const queryTenants = () => ({
  queryKey: ['tenants'] as const,
  queryFn: fetchTenants,
})

export const queryApplications = () => ({
  queryKey: ['applications'] as const,
  queryFn: fetchApplications,
})

export const queryServiceApiKeys = () => ({
  queryKey: ['serviceApiKeys'] as const,
  queryFn: fetchServiceApiKeys,
})

export const queryEnvironments = (applicationId: string) => ({
  queryKey: ['environments', applicationId] as const,
  queryFn: () => fetchEnvironmentsByApplicationId(applicationId),
  enabled: !!applicationId,
})

export const queryEndUsers = (environmentId: string) => ({
  queryKey: ['endUsers', environmentId] as const,
  queryFn: () => fetchEndUsers(environmentId),
  enabled: !!environmentId,
})

export const queryTenantEntitlements = (tenantId: string) => ({
  queryKey: ['tenantEntitlements', tenantId] as const,
  queryFn: () => fetchTenantEntitlements(tenantId),
  enabled: !!tenantId,
})
