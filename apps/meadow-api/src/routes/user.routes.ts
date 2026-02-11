import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context.js'
import { databaseMiddleware } from '../common/api/middleware/database.middleware.js'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware.js'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware.js'
import { sessionMiddleware } from '../common/api/middleware/session.middleware.js'
import { createDatabaseConnection } from '../common/database/database.js'
import { queries } from '../common/database/queries/queries.js'
import { env } from '../common/config/env.js'
import { ERROR, SUCCESS } from '../common/constants/http.js'
import { getUserById, updateUserProfile, updateUserProfileSchema } from '../modules/user/index.js'

const db = createDatabaseConnection(env.DATABASE_URL)

const user = new Hono<Env>()

user.use('*', pinoHttpMiddleware())
user.use('*', loggerContextMiddleware)
user.use('*', databaseMiddleware(db, queries))
user.use('*', sessionMiddleware)

user.get('/:id', async c => {
  const { db: dbCtx, logger } = c.var
  const result = await getUserById({ ...dbCtx, logger })(c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

user.patch('/:id', zValidator('json', updateUserProfileSchema), async c => {
  const { db: dbCtx, logger } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const targetId = c.req.param('id')

  if (userId !== targetId) return c.json({ message: ERROR }, 403)

  const result = await updateUserProfile({ ...dbCtx, logger })(targetId, c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

export { user as userRoutes }
