import { httpGet, httpPost } from '../../http/http.js'
import type { Tenant } from '@meadow/shared-types'

const get = httpGet(globalThis.fetch)
const post = httpPost(globalThis.fetch)

export const createSigninRequest = (ethereumAddress: string) =>
  post<{ id: string; message: string }>('/auth/signin', { body: { ethereumAddress } })

export const completeSignin = (id: string, ethereumAddress: string, signature: string) =>
  post<void>(`/auth/signin/${id}/complete`, { body: { ethereumAddress, signature } })

export const fetchCurrentTenant = () => get<Tenant>('/auth/me')

export const logout = () => post<void>('/auth/logout')
