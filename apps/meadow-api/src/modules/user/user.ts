import { DatabaseConnection } from '../../common/database/database.js'
import { DatabaseQueries } from '../../common/database/queries/queries.types.js'
import { PinoLogger } from '../../common/logging/logger.js'
import type { UpdateUserProfileInput, UpdateUserStatusInput } from './user.validation.js'

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
}

export const getUserById =
  ({ db, queries }: ServiceContext) =>
  async (id: string) =>
    queries.getUserById(db)(id)

export const getAllUsers =
  ({ db, queries }: ServiceContext) =>
  async () =>
    queries.getAllUsers(db)()

export const updateUserStatus =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: UpdateUserStatusInput) => {
    const updated = await queries.updateUserById(db)(id, { status: input.status })
    if (!updated) {
      logger.warn({ id }, 'User not found for status update')
      return null
    }
    return updated
  }

export const updateUserProfile =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: UpdateUserProfileInput) => {
    const updated = await queries.updateUserById(db)(id, input)
    if (!updated) {
      logger.warn({ id }, 'User not found for profile update')
      return null
    }
    return updated
  }
