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
  createClient,
  deleteClient,
  getClientById,
  getClientsByUserId,
  updateClient,
  createClientSchema,
  updateClientSchema,
} from '../modules/client/index.js'

const db = createDatabaseConnection(env.DATABASE_URL)

const client = new Hono<Env>()

client.use('*', pinoHttpMiddleware())
client.use('*', loggerContextMiddleware)
client.use('*', databaseMiddleware(db, queries))
client.use('*', hydraMiddleware)
client.use('*', sessionMiddleware)

client.get('/', async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const data = await getClientsByUserId({ ...dbCtx, logger, hydra })(userId)
  return c.json({ message: SUCCESS, data })
})

client.post('/', zValidator('json', createClientSchema), async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await createClient({ ...dbCtx, logger, hydra })(userId, c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 403)
  return c.json({ message: SUCCESS, data: result }, 201)
})

client.get('/:id', async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await getClientById({ ...dbCtx, logger, hydra })(userId, c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

client.patch('/:id', zValidator('json', updateClientSchema), async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await updateClient({ ...dbCtx, logger, hydra })(userId, c.req.param('id'), c.req.valid('json'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: result })
})

client.delete('/:id', async c => {
  const { db: dbCtx, logger, hydra } = c.var
  const userId = c.get('userId')
  if (!userId) return c.json({ message: ERROR }, 401)
  const result = await deleteClient({ ...dbCtx, logger, hydra })(userId, c.req.param('id'))
  if (!result) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS })
})

export { client as clientRoutes }
