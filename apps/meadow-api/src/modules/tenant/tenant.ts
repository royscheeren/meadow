import { DatabaseConnection } from '../../common/database/database.js'
import { DatabaseQueries } from '../../common/database/queries/queries.types.js'
import { PinoLogger } from '../../common/logging/logger.js'
import type { UpdateTenantProfileInput, UpdateTenantStatusInput } from './tenant.validation.js'

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
}

export const getTenantById =
  ({ db, queries }: ServiceContext) =>
  async (id: string) =>
    queries.getTenantById(db)(id)

export const getAllTenants =
  ({ db, queries }: ServiceContext) =>
  async () =>
    queries.getAllTenants(db)()

export const updateTenantStatus =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: UpdateTenantStatusInput) => {
    const updated = await queries.updateTenantById(db)(id, { status: input.status })
    if (!updated) {
      logger.warn({ id }, 'Tenant not found for status update')
      return null
    }
    return updated
  }

export const updateTenantProfile =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: UpdateTenantProfileInput) => {
    const { metadata: newMetadata, ...columnFields } = input

    if (newMetadata && Object.keys(newMetadata).length > 0) {
      const existing = await queries.getTenantById(db)(id)
      if (!existing) {
        logger.warn({ id }, 'Tenant not found for profile update')
        return null
      }

      const mergedMetadata = {
        ...((existing.metadata as Record<string, unknown>) ?? {}),
        ...newMetadata,
      }

      const updated = await queries.updateTenantById(db)(id, {
        ...columnFields,
        metadata: mergedMetadata,
      })
      return updated ?? null
    }

    const updated = await queries.updateTenantById(db)(id, columnFields)
    if (!updated) {
      logger.warn({ id }, 'Tenant not found for profile update')
      return null
    }
    return updated
  }
