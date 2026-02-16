import { DatabaseConnection } from '../../common/database/database.js'
import { DatabaseQueries } from '../../common/database/queries/queries.types.js'
import { PinoLogger } from '../../common/logging/logger.js'
import type { UpdateEndUserStatusInput } from './endUser.validation.js'

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
}

export const getAllUsers =
  ({ db, queries }: ServiceContext) =>
  async (environmentId: string) =>
    queries.getAllEnvironmentUsers(db)(environmentId)

export const getUserById =
  ({ db, queries }: ServiceContext) =>
  async (environmentId: string, userId: string) =>
    queries.getEnvironmentUserById(db)(environmentId, userId)

export const updateUserStatus =
  ({ db, queries, logger }: ServiceContext) =>
  async (environmentId: string, userId: string, input: UpdateEndUserStatusInput) => {
    const updated = await queries.updateEnvironmentUser(db)(environmentId, userId, { status: input.status })
    if (!updated) {
      logger.warn({ environmentId, userId }, 'End user not found for status update')
      return null
    }
    return updated
  }
