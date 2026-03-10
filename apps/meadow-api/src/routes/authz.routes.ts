import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context'
import { databaseMiddleware } from '../common/api/middleware/database.middleware'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware'
import { serviceAuthMiddleware } from '../common/api/middleware/service-auth.middleware'
import { createDatabaseConnection } from '../common/database/database'
import { queries } from '../common/database/queries/queries'
import { env } from '../common/config/env'
import { ERROR, SUCCESS } from '../common/constants/http'
import { checkAuthorization, authzCheckSchema } from '../modules/authz/index'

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
