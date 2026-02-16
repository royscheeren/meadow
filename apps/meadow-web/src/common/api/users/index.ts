import { httpGet, httpPatch } from '../../http/http.js'
import type { Tenant, EndUser } from '@meadow/shared-types'

const get = httpGet(globalThis.fetch)
const patch = httpPatch(globalThis.fetch)

// Tenant admin API (admin only)
export const fetchTenants = () => get<Tenant[]>('/admin/tenants')

export const fetchTenantById = (id: string) => get<Tenant>(`/tenants/${id}`)

export const updateTenantStatus = (id: string, status: 'approved' | 'rejected') =>
  patch<Tenant>(`/admin/tenants/${id}/status`, { body: { status } })

// End user API (environment-scoped)
export const fetchEndUsers = (environmentId: string) =>
  get<EndUser[]>(`/users?environmentId=${environmentId}`)

export const fetchEndUserById = (environmentId: string, id: string) =>
  get<EndUser>(`/users/${id}?environmentId=${environmentId}`)

export const updateEndUserStatus = (environmentId: string, id: string, status: 'active' | 'blocked') =>
  patch<EndUser>(`/users/${id}/status?environmentId=${environmentId}`, { body: { status } })
