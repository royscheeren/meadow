import { httpGet, httpPost, httpPatch, httpDelete } from '../../http/http.js'
import type { Environment, EnvironmentType } from '@meadow/shared-types'

const get = httpGet(globalThis.fetch)
const post = httpPost(globalThis.fetch)
const patch = httpPatch(globalThis.fetch)
const del = httpDelete(globalThis.fetch)

export type UpdateEnvironmentInput = {
  redirect_uris?: string[]
  post_logout_redirect_uris?: string[]
  grant_types?: string[]
  response_types?: string[]
  scope?: string
  token_endpoint_auth_method?: string
  client_uri?: string | null
  logo_uri?: string | null
  allowed_cors_origins?: string[]
}

export const fetchEnvironmentsByApplicationId = (appId: string) =>
  get<Environment[]>(`/applications/${appId}/environments`)

export const createEnvironment = (appId: string, input: { type: EnvironmentType }) =>
  post<Environment>(`/applications/${appId}/environments`, { body: input as Record<string, unknown> })

export const updateEnvironment = (appId: string, envId: string, input: UpdateEnvironmentInput) =>
  patch<Environment>(`/applications/${appId}/environments/${envId}`, { body: input as Record<string, unknown> })

export const deleteEnvironment = (appId: string, envId: string) =>
  del<void>(`/applications/${appId}/environments/${envId}`)
