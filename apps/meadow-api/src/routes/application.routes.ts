import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'

import { Env } from '../common/api/context.js'
import { databaseMiddleware } from '../common/api/middleware/database.middleware.js'
import { hydraMiddleware } from '../common/api/middleware/hydra.middleware.js'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware.js'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware.js'
import { sessionMiddleware } from '../common/api/middleware/session.middleware.js'
import { createDatabaseConnection } from '../common/database/database.js'
import { queries } from '../common/database/queries/queries.js'
import { env } from '../common/config/env.js'
import { ERROR, SUCCESS } from '../common/constants/http.js'
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  getApplicationsByUserId,
  updateApplication,
  createApplicationSchema,
  updateApplicationSchema,
} from '../modules/application/index.js'

const db = createDatabaseConnection(env.DATABASE_URL)

const application = new Hono<Env>()

application.use('*', pinoHttpMiddleware())
application.use('*', loggerContextMiddleware)
application.use('*', databaseMiddleware(db, queries))
application.use('*', hydraMiddleware)
application.use('*', sessionMiddleware)

application.get('/', async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const data = await getApplicationsByUserId({ ...dbCtx, logger, hydra })(userId)
  return c.json({ message: SUCCESS, data })
})

application.post('/', zValidator('json', createApplicationSchema), async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await createApplication({ ...dbCtx, logger, hydra })(userId, c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 403)
  return c.json({ message: SUCCESS, data: result }, 201)
})

application.get('/:id', async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await getApplicationById({ ...dbCtx, logger, hydra })(userId, c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

application.patch('/:id', zValidator('json', updateApplicationSchema), async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await updateApplication({ ...dbCtx, logger, hydra })(userId, c.req.param('id'), c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

application.delete('/:id', async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await deleteApplication({ ...dbCtx, logger, hydra })(userId, c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS })
})

export { application as applicationRoutes }
