import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context'
import { csrfMiddleware } from '../common/api/middleware/csrf.middleware'
import { databaseMiddleware } from '../common/api/middleware/database.middleware'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware'
import { sessionMiddleware } from '../common/api/middleware/session.middleware'
import { rlsMiddleware } from '../common/api/middleware/rls.middleware'
import { createDatabaseConnection } from '../common/database/database'
import { queries } from '../common/database/queries/queries'
import { env } from '../common/config/env'
import { ERROR, SUCCESS } from '../common/constants/http'
import { getAllUsers, getUserById, updateUserStatus, updateEndUserStatusSchema } from '../modules/endUser/index'

const db = createDatabaseConnection(env.DATABASE_URL)

const endUser = new Hono<Env>()

endUser.use('*', pinoHttpMiddleware())
endUser.use('*', loggerContextMiddleware)
endUser.use('*', databaseMiddleware(db, queries))
endUser.use('*', csrfMiddleware)
endUser.use('*', sessionMiddleware)
endUser.use('*', rlsMiddleware)

endUser.get('/', async c => {
  const { db: dbCtx, logger } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const environmentId = c.req.query('environmentId')
  if (!environmentId) return c.json({ message: 'environmentId query param required' }, 400)
  const data = await getAllUsers({ ...dbCtx, logger })(environmentId)
  return c.json({ message: SUCCESS, data })
})

endUser.get('/:id', async c => {
  const { db: dbCtx, logger } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const environmentId = c.req.query('environmentId')
  if (!environmentId) return c.json({ message: 'environmentId query param required' }, 400)
  const result = await getUserById({ ...dbCtx, logger })(environmentId, c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

endUser.patch('/:id/status', zValidator('json', updateEndUserStatusSchema), async c => {
  const { db: dbCtx, logger } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const environmentId = c.req.query('environmentId')
  if (!environmentId) return c.json({ message: 'environmentId query param required' }, 400)
  const result = await updateUserStatus({ ...dbCtx, logger })(environmentId, c.req.param('id'), c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

export { endUser as endUserRoutes }
