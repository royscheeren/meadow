import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context.js'
import { databaseMiddleware } from '../common/api/middleware/database.middleware.js'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware.js'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware.js'
import { serviceAuthMiddleware } from '../common/api/middleware/service-auth.middleware.js'
import { createDatabaseConnection } from '../common/database/database.js'
import { queries } from '../common/database/queries/queries.js'
import { env } from '../common/config/env.js'
import { ERROR, SUCCESS } from '../common/constants/http.js'
import { checkAuthorization, authzCheckSchema } from '../modules/authz/index.js'

const db = createDatabaseConnection(env.DATABASE_URL)

const authz = new Hono<Env>()

authz.use('*', pinoHttpMiddleware())
authz.use('*', loggerContextMiddleware)
authz.use('*', databaseMiddleware(db, queries))
authz.use('*', serviceAuthMiddleware)

authz.post('/check', zValidator('json', authzCheckSchema), async c => {
  const { db: dbCtx, logger } = c.var
  const serviceName = c.get('serviceName')

  if (!serviceName) return c.json({ message: ERROR }, 401)

  const result = await checkAuthorization({ ...dbCtx, logger })(serviceName, c.req.valid('json'))
  return c.json({ message: SUCCESS, data: result })
})

export { authz as authzRoutes }
