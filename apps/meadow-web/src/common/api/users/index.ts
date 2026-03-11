import type { EndUser, Tenant } from '@meadow/shared-types'
import { httpGet, httpPatch, httpPost } from '../../http/http'

const get = httpGet(globalThis.fetch)
const patch = httpPatch(globalThis.fetch)
const post = httpPost(globalThis.fetch)

// Tenant admin API (admin only)
export const fetchTenants = () => get<Tenant[]>('/admin/tenants')
export const fetchAdminTenantById = (id: string) => get<Tenant>(`/admin/tenants/${id}`)
export const updateAdminTenantProfile = (
  id: string,
  input: { metadata?: Record<string, unknown>; [key: string]: unknown },
) => patch<Tenant>(`/admin/tenants/${id}`, { body: input as Record<string, unknown> })
export const transitionTenant = (id: string, action: 'approve' | 'reject' | 'suspend' | 'archive') =>
  post<Tenant>(`/admin/tenants/${id}/transitions`, { body: { action } })

export const fetchTenantById = (id: string) => get<Tenant>(`/tenants/${id}`)

// End user API (environment-scoped)
export const fetchEndUsers = (environmentId: string) => get<EndUser[]>(`/users?environmentId=${environmentId}`)

export const fetchEndUserById = (environmentId: string, id: string) =>
  get<EndUser>(`/users/${id}?environmentId=${environmentId}`)

export const updateEndUserStatus = (environmentId: string, id: string, status: 'active' | 'blocked') =>
  patch<EndUser>(`/users/${id}/status?environmentId=${environmentId}`, { body: { status } })
