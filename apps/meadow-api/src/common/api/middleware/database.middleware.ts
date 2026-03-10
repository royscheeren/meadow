import { createMiddleware } from 'hono/factory'

import { DatabaseConnection } from '../../database/database'
import { DatabaseQueries } from '../../database/queries/queries.types'
import { Env } from '../context'

export const databaseMiddleware = (db: DatabaseConnection, queries: DatabaseQueries) =>
  createMiddleware<Env>(async (c, next) => {
    c.set('db', { db, queries })
    await next()
  })
