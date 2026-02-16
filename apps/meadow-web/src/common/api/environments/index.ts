import { httpGet, httpPost, httpDelete } from '../../http/http.js'
import type { Environment, EnvironmentType } from '@meadow/shared-types'

const get = httpGet(globalThis.fetch)
const post = httpPost(globalThis.fetch)
const del = httpDelete(globalThis.fetch)

export const fetchEnvironmentsByApplicationId = (appId: string) =>
  get<Environment[]>(`/applications/${appId}/environments`)

export const createEnvironment = (appId: string, input: { type: EnvironmentType }) =>
  post<Environment>(`/applications/${appId}/environments`, { body: input as Record<string, unknown> })

export const deleteEnvironment = (appId: string, envId: string) =>
  del<void>(`/applications/${appId}/environments/${envId}`)
