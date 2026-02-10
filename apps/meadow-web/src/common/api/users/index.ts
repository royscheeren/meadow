import { httpGet, httpPatch } from '../../http/http.js'
import type { User } from '@meadow/shared-types'

const get = httpGet(globalThis.fetch)
const patch = httpPatch(globalThis.fetch)

export const fetchUsers = () => get<User[]>('/admin/users')

export const fetchUserById = (id: string) => get<User>(`/users/${id}`)

export const updateUserStatus = (id: string, status: 'approved' | 'rejected') =>
  patch<User>(`/admin/users/${id}/status`, { body: { status } })
