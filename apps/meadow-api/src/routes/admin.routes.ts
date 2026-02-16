import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context.js'
import { adminMiddleware } from '../common/api/middleware/admin.middleware.js'
import { databaseMiddleware } from '../common/api/middleware/database.middleware.js'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware.js'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware.js'
import { sessionMiddleware } from '../common/api/middleware/session.middleware.js'
import { createDatabaseConnection } from '../common/database/database.js'
import { queries } from '../common/database/queries/queries.js'
import { env } from '../common/config/env.js'
import { ERROR, SUCCESS } from '../common/constants/http.js'
import { getAllTenants, updateTenantStatus, updateTenantStatusSchema } from '../modules/tenant/index.js'

const db = createDatabaseConnection(env.DATABASE_URL)

const admin = new Hono<Env>()

admin.use('*', pinoHttpMiddleware())
admin.use('*', loggerContextMiddleware)
admin.use('*', databaseMiddleware(db, queries))
admin.use('*', sessionMiddleware)
admin.use('*', adminMiddleware)

admin.get('/tenants', async c => {
  const { db: dbCtx, logger } = c.var
  const data = await getAllTenants({ ...dbCtx, logger })()
  return c.json({ message: SUCCESS, data })
})

admin.patch('/tenants/:id/status', zValidator('json', updateTenantStatusSchema), async c => {
  const { db: dbCtx, logger } = c.var
  const result = await updateTenantStatus({ ...dbCtx, logger })(c.req.param('id'), c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

admin.delete('/tenants/:id', async c => {
  const { db: dbCtx } = c.var
  await dbCtx.queries.updateTenantById(dbCtx.db)(c.req.param('id'), { status: 'rejected' })
  return c.json({ message: SUCCESS })
})

export { admin as adminRoutes }
