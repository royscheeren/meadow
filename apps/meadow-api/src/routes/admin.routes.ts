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
import {
  createServiceApiKey,
  createServiceApiKeySchema,
  createTenantEntitlement,
  createTenantEntitlementSchema,
  deleteTenantEntitlement,
  getServiceApiKeys,
  getTenantEntitlements,
  revokeServiceApiKey,
  rotateServiceApiKey,
  rotateServiceApiKeySchema,
  updateTenantEntitlement,
  updateTenantEntitlementSchema,
} from '../modules/authz/index.js'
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

admin.get('/service-keys', async c => {
  const { db: dbCtx, logger } = c.var
  const data = await getServiceApiKeys({ ...dbCtx, logger })()
  return c.json({ message: SUCCESS, data })
})

admin.post('/service-keys', zValidator('json', createServiceApiKeySchema), async c => {
  const { db: dbCtx, logger } = c.var
  const data = await createServiceApiKey({ ...dbCtx, logger })(c.req.valid('json'))
  return c.json({ message: SUCCESS, data }, 201)
})

admin.post('/service-keys/:id/rotate', zValidator('json', rotateServiceApiKeySchema), async c => {
  const { db: dbCtx, logger } = c.var
  const data = await rotateServiceApiKey({ ...dbCtx, logger })(c.req.param('id'), c.req.valid('json'))
  if (!data) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data })
})

admin.post('/service-keys/:id/revoke', async c => {
  const { db: dbCtx, logger } = c.var
  const data = await revokeServiceApiKey({ ...dbCtx, logger })(c.req.param('id'))
  if (!data) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data })
})

admin.get('/tenants/:id/entitlements', async c => {
  const { db: dbCtx, logger } = c.var
  const data = await getTenantEntitlements({ ...dbCtx, logger })(c.req.param('id'))
  return c.json({ message: SUCCESS, data })
})

admin.post('/tenants/:id/entitlements', zValidator('json', createTenantEntitlementSchema), async c => {
  const { db: dbCtx, logger } = c.var
  const data = await createTenantEntitlement({ ...dbCtx, logger })(c.req.param('id'), c.req.valid('json'))
  if (!data) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data }, 201)
})

admin.patch('/tenants/:id/entitlements/:entitlementId', zValidator('json', updateTenantEntitlementSchema), async c => {
  const { db: dbCtx, logger } = c.var
  const data = await updateTenantEntitlement({ ...dbCtx, logger })(
    c.req.param('id'),
    c.req.param('entitlementId'),
    c.req.valid('json'),
  )
  if (!data) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data })
})

admin.delete('/tenants/:id/entitlements/:entitlementId', async c => {
  const { db: dbCtx, logger } = c.var
  const data = await deleteTenantEntitlement({ ...dbCtx, logger })(c.req.param('id'), c.req.param('entitlementId'))
  if (!data) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data })
})

export { admin as adminRoutes }
