import { createMiddleware } from 'hono/factory'

import { DatabaseConnection } from '../../database/database.js'
import { DatabaseQueries } from '../../database/queries/queries.types.js'
import { Env } from '../context.js'

export const databaseMiddleware = (db: DatabaseConnection, queries: DatabaseQueries) =>
  createMiddleware<Env>(async (c, next) => {
    c.set('db', { db, queries })
    await next()
  })
