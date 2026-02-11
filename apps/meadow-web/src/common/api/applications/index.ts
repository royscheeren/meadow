import { httpDelete, httpGet, httpPatch, httpPost } from '../../http/http.js'
import type { Application } from '@meadow/shared-types'

const get = httpGet(globalThis.fetch)
const post = httpPost(globalThis.fetch)
const patch = httpPatch(globalThis.fetch)
const del = httpDelete(globalThis.fetch)

export type CreateApplicationInput = {
  name: string
  redirectUris: string[]
  grantTypes?: string[]
  responseTypes?: string[]
  scope?: string
  tokenEndpointAuthMethod?: string
}

export type UpdateApplicationInput = Partial<CreateApplicationInput>

export const fetchApplications = () => get<Application[]>('/applications')

export const fetchApplicationById = (id: string) => get<Application>(`/applications/${id}`)

export const createApplication = (input: CreateApplicationInput) => post<Application>('/applications', { body: input as Record<string, unknown> })

export const updateApplication = (id: string, input: UpdateApplicationInput) =>
  patch<Application>(`/applications/${id}`, { body: input as Record<string, unknown> })

export const deleteApplication = (id: string) => del<void>(`/applications/${id}`)
