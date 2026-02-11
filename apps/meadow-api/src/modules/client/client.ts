import { DatabaseConnection } from '../../common/database/database.js'
import { DatabaseQueries } from '../../common/database/queries/queries.types.js'
import { HydraAdmin } from '../../common/hydra/client.js'
import * as oidc from '../../common/hydra/oidc.js'
import { PinoLogger } from '../../common/logging/logger.js'
import type { CreateClientInput, UpdateClientInput } from './client.validation.js'

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
  hydra: HydraAdmin
}

export const createClient =
  ({ db, queries, logger, hydra }: ServiceContext) =>
  async (userId: string, input: CreateClientInput) => {
    const user = await queries.getUserById(db)(userId)
    if (!user || user.status !== 'approved') {
      logger.warn({ userId }, 'User not approved for client creation')
      return null
    }

    const { data: hydraClient } = await oidc.createClient(hydra)({
      client_name: input.name,
      redirect_uris: input.redirectUris,
      grant_types: input.grantTypes,
      response_types: input.responseTypes,
      scope: input.scope,
      token_endpoint_auth_method: input.tokenEndpointAuthMethod,
    })

    const clientId = hydraClient.client_id
    if (!clientId) throw new Error('Expected client_id from Hydra')

    const ownership = await queries.insertOidcClient(db)({
      userId,
      hydraClientId: clientId,
      name: input.name,
    })

    return { ...ownership, hydraClient }
  }

export const getClientsByUserId =
  ({ db, queries, hydra }: ServiceContext) =>
  async (userId: string) => {
    const ownerships = await queries.getOidcClientsByUserId(db)(userId)
    const clients = await Promise.all(
      ownerships.map(async o => {
        const { data } = await oidc.getClient(hydra)(o.hydraClientId)
        return { ...o, hydraClient: data }
      }),
    )
    return clients
  }

export const getClientById =
  ({ db, queries, hydra }: ServiceContext) =>
  async (userId: string, hydraClientId: string) => {
    const ownership = await queries.getOidcClientByHydraId(db)(hydraClientId)
    if (!ownership || ownership.userId !== userId) return null
    const { data } = await oidc.getClient(hydra)(hydraClientId)
    return { ...ownership, hydraClient: data }
  }

export const updateClient =
  ({ db, queries, hydra }: ServiceContext) =>
  async (userId: string, hydraClientId: string, input: UpdateClientInput) => {
    const ownership = await queries.getOidcClientByHydraId(db)(hydraClientId)
    if (!ownership || ownership.userId !== userId) return null

    const patch: Record<string, unknown> = {}
    if (input.name) patch.client_name = input.name
    if (input.redirectUris) patch.redirect_uris = input.redirectUris
    if (input.grantTypes) patch.grant_types = input.grantTypes
    if (input.responseTypes) patch.response_types = input.responseTypes
    if (input.scope) patch.scope = input.scope
    if (input.tokenEndpointAuthMethod) patch.token_endpoint_auth_method = input.tokenEndpointAuthMethod

    const { data: hydraClient } = await oidc.updateClient(hydra)(hydraClientId, patch)
    return { ...ownership, hydraClient }
  }

export const deleteClient =
  ({ db, queries, hydra }: ServiceContext) =>
  async (userId: string, hydraClientId: string) => {
    const ownership = await queries.getOidcClientByHydraId(db)(hydraClientId)
    if (!ownership || ownership.userId !== userId) return null

    await oidc.deleteClient(hydra)(hydraClientId)
    await queries.deleteOidcClient(db)(hydraClientId)
    return true
  }
