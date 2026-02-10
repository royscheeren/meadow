import { httpDelete, httpGet, httpPatch, httpPost } from '../../http/http.js'
import type { OidcClient } from '@meadow/shared-types'

const get = httpGet(globalThis.fetch)
const post = httpPost(globalThis.fetch)
const patch = httpPatch(globalThis.fetch)
const del = httpDelete(globalThis.fetch)

export type CreateClientInput = {
  name: string
  redirectUris: string[]
  grantTypes?: string[]
  responseTypes?: string[]
  scope?: string
  tokenEndpointAuthMethod?: string
}

export type UpdateClientInput = Partial<CreateClientInput>

export const fetchClients = () => get<OidcClient[]>('/clients')

export const fetchClientById = (id: string) => get<OidcClient>(`/clients/${id}`)

export const createClient = (input: CreateClientInput) => post<OidcClient>('/clients', { body: input as Record<string, unknown> })

export const updateClient = (id: string, input: UpdateClientInput) =>
  patch<OidcClient>(`/clients/${id}`, { body: input as Record<string, unknown> })

export const deleteClient = (id: string) => del<void>(`/clients/${id}`)
