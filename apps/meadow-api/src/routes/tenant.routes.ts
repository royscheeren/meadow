import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context'
import { csrfMiddleware } from '../common/api/middleware/csrf.middleware'
import { databaseMiddleware } from '../common/api/middleware/database.middleware'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware'
import { sessionMiddleware } from '../common/api/middleware/session.middleware'
import { env } from '../common/config/env'
import { ERROR, SUCCESS } from '../common/constants/http'
import { createDatabaseConnection } from '../common/database/database'
import { queries } from '../common/database/queries/queries'
import { getTenantById, updateTenantProfile, updateTenantProfileSchema } from '../modules/tenant/index'

const db = createDatabaseConnection(env.DATABASE_URL)

const tenant = new Hono<Env>()

tenant.use('*', pinoHttpMiddleware())
tenant.use('*', loggerContextMiddleware)
tenant.use('*', databaseMiddleware(db, queries))
tenant.use('*', csrfMiddleware)
tenant.use('*', sessionMiddleware)

tenant.get('/:id', async (c) => {
  const { db: dbCtx, logger } = c.var
  const tenantId = c.get('tenantId')
  const targetId = c.req.param('id')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  if (tenantId !== targetId) return c.json({ message: ERROR }, 403)

  const result = await getTenantById({ ...dbCtx, logger })(targetId)
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

tenant.patch('/:id', zValidator('json', updateTenantProfileSchema), async (c) => {
  const { db: dbCtx, logger } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const targetId = c.req.param('id')

  if (tenantId !== targetId) return c.json({ message: ERROR }, 403)

  const result = await updateTenantProfile({ ...dbCtx, logger })(targetId, c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

export { tenant as tenantRoutes }
