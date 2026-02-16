import type { OAuth2Client } from '@ory/hydra-client'

import { DatabaseConnection } from '../../common/database/database.js'
import { DatabaseQueries } from '../../common/database/queries/queries.types.js'
import { HydraAdmin } from '../../common/hydra/client.js'
import * as oidc from '../../common/hydra/oidc.js'
import { PinoLogger } from '../../common/logging/logger.js'
import type { CreateApplicationInput, UpdateApplicationInput, CreateEnvironmentInput, UpdateEnvironmentInput } from './application.validation.js'

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
  hydra: HydraAdmin
}

const flattenEnvironmentWithHydra = (env: Record<string, unknown>, hydraClient: OAuth2Client) => ({
  ...env,
  redirect_uris: hydraClient.redirect_uris ?? [],
  post_logout_redirect_uris: hydraClient.post_logout_redirect_uris ?? [],
  grant_types: hydraClient.grant_types ?? [],
  response_types: hydraClient.response_types ?? [],
  scope: hydraClient.scope ?? '',
  token_endpoint_auth_method: hydraClient.token_endpoint_auth_method ?? '',
  client_uri: hydraClient.client_uri ?? null,
  logo_uri: hydraClient.logo_uri ?? null,
  allowed_cors_origins: hydraClient.allowed_cors_origins ?? [],
  client_secret: hydraClient.client_secret ?? null,
})

export const createApplication =
  ({ db, queries, logger, hydra }: ServiceContext) =>
  async (tenantId: string, input: CreateApplicationInput) => {
    const tenant = await queries.getTenantById(db)(tenantId)
    if (!tenant || tenant.status !== 'approved') {
      logger.warn({ tenantId }, 'Tenant not approved for application creation')
      return null
    }

    const app = await queries.insertApplication(db)({
      tenantId,
      name: input.name,
    })

    const { data: hydraClient } = await oidc.createClient(hydra)({
      client_name: `${input.name} (development)`,
      redirect_uris: input.redirectUris,
      post_logout_redirect_uris: input.postLogoutRedirectUris,
      grant_types: input.grantTypes,
      response_types: input.responseTypes,
      scope: input.scope,
      token_endpoint_auth_method: input.tokenEndpointAuthMethod,
      client_uri: input.clientUri || undefined,
      logo_uri: input.logoUri || undefined,
      allowed_cors_origins: input.allowedCorsOrigins,
    })

    const clientId = hydraClient.client_id
    if (!clientId) throw new Error('Expected client_id from Hydra')

    const devEnv = await queries.insertEnvironment(db)({
      applicationId: app.id,
      tenantId,
      type: 'development',
      hydraClientId: clientId,
    })

    const enrichedEnv = flattenEnvironmentWithHydra(devEnv as Record<string, unknown>, hydraClient)
    return { ...app, environments: [enrichedEnv] }
  }

export const getApplicationsByTenantId =
  ({ db, queries, hydra }: ServiceContext) =>
  async (tenantId: string) => {
    const apps = await queries.getApplicationsByTenantId(db)(tenantId)
    const enriched = await Promise.all(
      apps.map(async app => {
        const environments = await Promise.all(
          (app.environments ?? []).map(async env => {
            try {
              const { data } = await oidc.getClient(hydra)(env.hydraClientId)
              return flattenEnvironmentWithHydra(env as Record<string, unknown>, data)
            } catch {
              return { ...env, redirect_uris: [], post_logout_redirect_uris: [], grant_types: [], response_types: [], scope: '', token_endpoint_auth_method: '', client_uri: null, logo_uri: null, allowed_cors_origins: [], client_secret: null }
            }
          }),
        )
        return { ...app, environments }
      }),
    )
    return enriched
  }

export const getApplicationById =
  ({ db, queries, hydra }: ServiceContext) =>
  async (tenantId: string, appId: string) => {
    const app = await queries.getApplicationById(db)(appId)
    if (!app || app.tenantId !== tenantId) return null
    const environments = await Promise.all(
      (app.environments ?? []).map(async env => {
        const { data } = await oidc.getClient(hydra)(env.hydraClientId)
        return flattenEnvironmentWithHydra(env as Record<string, unknown>, data)
      }),
    )
    return { ...app, environments }
  }

export const updateApplication =
  (ctx: ServiceContext) =>
  async (tenantId: string, appId: string, input: UpdateApplicationInput) => {
    const app = await ctx.queries.getApplicationById(ctx.db)(appId)
    if (!app || app.tenantId !== tenantId) return null
    await ctx.queries.updateApplicationName(ctx.db)(appId, input.name)
    return getApplicationById(ctx)(tenantId, appId)
  }

export const deleteApplication =
  ({ db, queries, hydra }: ServiceContext) =>
  async (tenantId: string, appId: string) => {
    const app = await queries.getApplicationById(db)(appId)
    if (!app || app.tenantId !== tenantId) return null
    for (const env of app.environments ?? []) {
      try { await oidc.deleteClient(hydra)(env.hydraClientId) } catch { /* may be gone */ }
    }
    await queries.deleteApplication(db)(appId)
    return true
  }

export const createEnvironment =
  ({ db, queries, hydra }: ServiceContext) =>
  async (tenantId: string, applicationId: string, input: CreateEnvironmentInput) => {
    const app = await queries.getApplicationById(db)(applicationId)
    if (!app || app.tenantId !== tenantId) return null
    const existing = await queries.getEnvironmentByAppAndType(db)(applicationId, input.type)
    if (existing) return null
    const { data: hydraClient } = await oidc.createClient(hydra)({
      client_name: `${app.name} (${input.type})`,
      redirect_uris: ['http://localhost:3000/callback'],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      scope: 'openid profile email offline_access',
      token_endpoint_auth_method: 'client_secret_basic',
    })
    const clientId = hydraClient.client_id
    if (!clientId) throw new Error('Expected client_id from Hydra')
    const env = await queries.insertEnvironment(db)({
      applicationId,
      tenantId,
      type: input.type,
      hydraClientId: clientId,
    })
    return flattenEnvironmentWithHydra(env as Record<string, unknown>, hydraClient)
  }

export const getEnvironmentDetail =
  ({ db, queries, hydra }: ServiceContext) =>
  async (tenantId: string, environmentId: string) => {
    const env = await queries.getEnvironmentById(db)(environmentId)
    if (!env || env.tenantId !== tenantId) return null
    const { data } = await oidc.getClient(hydra)(env.hydraClientId)
    return flattenEnvironmentWithHydra(env as Record<string, unknown>, data)
  }

export const deleteEnvironment =
  ({ db, queries, hydra }: ServiceContext) =>
  async (tenantId: string, applicationId: string, environmentId: string) => {
    const env = await queries.getEnvironmentById(db)(environmentId)
    if (!env || env.tenantId !== tenantId || env.applicationId !== applicationId) return null
    try { await oidc.deleteClient(hydra)(env.hydraClientId) } catch { /* may be gone */ }
    await queries.deleteEnvironment(db)(environmentId)
    return true
  }

export const updateEnvironment =
  ({ db, queries, hydra, logger }: ServiceContext) =>
  async (tenantId: string, applicationId: string, environmentId: string, input: UpdateEnvironmentInput) => {
    const env = await queries.getEnvironmentById(db)(environmentId)
    if (!env || env.tenantId !== tenantId || env.applicationId !== applicationId) return null

    const { data: current } = await oidc.getClient(hydra)(env.hydraClientId)

    const merged = { ...current }
    if (input.redirect_uris !== undefined) merged.redirect_uris = input.redirect_uris
    if (input.post_logout_redirect_uris !== undefined) merged.post_logout_redirect_uris = input.post_logout_redirect_uris
    if (input.grant_types !== undefined) merged.grant_types = input.grant_types
    if (input.response_types !== undefined) merged.response_types = input.response_types
    if (input.scope !== undefined) merged.scope = input.scope
    if (input.token_endpoint_auth_method !== undefined) merged.token_endpoint_auth_method = input.token_endpoint_auth_method
    if (input.client_uri !== undefined) merged.client_uri = input.client_uri ?? undefined
    if (input.logo_uri !== undefined) merged.logo_uri = input.logo_uri ?? undefined
    if (input.allowed_cors_origins !== undefined) merged.allowed_cors_origins = input.allowed_cors_origins

    logger.info({ environmentId, applicationId }, 'Updating Hydra client for environment')
    const { data: updated } = await oidc.updateClient(hydra)(env.hydraClientId, merged)
    return flattenEnvironmentWithHydra(env as Record<string, unknown>, updated)
  }
