import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context.js'
import { databaseMiddleware } from '../common/api/middleware/database.middleware.js'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware.js'
import { hydraMiddleware } from '../common/api/middleware/hydra.middleware.js'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware.js'
import { rlsMiddleware } from '../common/api/middleware/rls.middleware.js'
import { sessionMiddleware } from '../common/api/middleware/session.middleware.js'
import { env } from '../common/config/env.js'
import { ERROR, SUCCESS } from '../common/constants/http.js'
import { createDatabaseConnection } from '../common/database/database.js'
import { queries } from '../common/database/queries/queries.js'
import {
  createApplication,
  createApplicationSchema,
  createEnvironment,
  createEnvironmentSchema,
  deleteApplication,
  deleteEnvironment,
  getApplicationById,
  getApplicationsByTenantId,
  updateApplication,
  updateApplicationSchema,
  updateEnvironment,
  updateEnvironmentSchema,
} from '../modules/application/index.js'

const db = createDatabaseConnection(env.DATABASE_URL)
const application = new Hono<Env>()

application.use('*', pinoHttpMiddleware())
application.use('*', loggerContextMiddleware)
application.use('*', databaseMiddleware(db, queries))
application.use('*', hydraMiddleware)
application.use('*', sessionMiddleware)
application.use('*', rlsMiddleware)

application.get('/', async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const data = await getApplicationsByTenantId({ ...dbCtx, logger, hydra })(tenantId)
  return c.json({ message: SUCCESS, data })
})

application.post('/', zValidator('json', createApplicationSchema), async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const result = await createApplication({ ...dbCtx, logger, hydra })(tenantId, c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 403)
  return c.json({ message: SUCCESS, data: result }, 201)
})

application.get('/:id', async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const result = await getApplicationById({ ...dbCtx, logger, hydra })(tenantId, c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

application.patch('/:id', zValidator('json', updateApplicationSchema), async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const result = await updateApplication({ ...dbCtx, logger, hydra })(tenantId, c.req.param('id'), c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

application.delete('/:id', async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const result = await deleteApplication({ ...dbCtx, logger, hydra })(tenantId, c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS })
})

// Environment routes
application.get('/:appId/environments', async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const app = await getApplicationById({ ...dbCtx, logger, hydra })(tenantId, c.req.param('appId'))
  if (!app) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: app.environments })
})

application.post('/:appId/environments', zValidator('json', createEnvironmentSchema), async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const result = await createEnvironment({ ...dbCtx, logger, hydra })(
    tenantId,
    c.req.param('appId'),
    c.req.valid('json'),
  )
  if (!result) return c.json({ message: ERROR }, 409)
  return c.json({ message: SUCCESS, data: result }, 201)
})

application.patch('/:appId/environments/:envId', zValidator('json', updateEnvironmentSchema), async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const result = await updateEnvironment({ ...dbCtx, logger, hydra })(
    tenantId,
    c.req.param('appId'),
    c.req.param('envId'),
    c.req.valid('json'),
  )
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

application.delete('/:appId/environments/:envId', async (c) => {
  const { db: dbCtx, logger, hydra } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const result = await deleteEnvironment({ ...dbCtx, logger, hydra })(
    tenantId,
    c.req.param('appId'),
    c.req.param('envId'),
  )
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS })
})

export { application as applicationRoutes }
