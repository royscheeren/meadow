import { fetchApplications } from '../api/applications/index'
import { fetchCurrentTenant } from '../api/auth/index'
import { fetchServiceApiKeys, fetchTenantEntitlements } from '../api/authz/index'
import { fetchEnvironmentsByApplicationId } from '../api/environments/index'
import { fetchAdminTenantById, fetchEndUsers, fetchTenants } from '../api/users/index'

export const queryCurrentTenant = () => ({
  queryKey: ['currentTenant'] as const,
  queryFn: fetchCurrentTenant,
  retry: false,
})

export const queryTenants = () => ({
  queryKey: ['tenants'] as const,
  queryFn: fetchTenants,
})

export const queryAdminTenant = (tenantId: string) => ({
  queryKey: ['adminTenant', tenantId] as const,
  queryFn: () => fetchAdminTenantById(tenantId),
  enabled: !!tenantId,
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
