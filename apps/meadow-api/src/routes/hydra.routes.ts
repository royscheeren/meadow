import { zValidator } from '@hono/zod-validator'
import { Effect } from 'effect'
import { Hono } from 'hono'

import { Env } from '../common/api/context.js'
import { databaseMiddleware } from '../common/api/middleware/database.middleware.js'
import { hydraMiddleware } from '../common/api/middleware/hydra.middleware.js'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware.js'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware.js'
import { createDatabaseConnection } from '../common/database/database.js'
import { queries } from '../common/database/queries/queries.js'
import { env } from '../common/config/env.js'
import { ERROR, SUCCESS } from '../common/constants/http.js'
import {
  initiateLogin,
  completeLogin,
  handleConsent,
  initiateLoginSchema,
  completeLoginSchema,
  consentSchema,
} from '../modules/hydra/index.js'

const db = createDatabaseConnection(env.DATABASE_URL)

const hydra = new Hono<Env>()

hydra.use('*', pinoHttpMiddleware())
hydra.use('*', loggerContextMiddleware)
hydra.use('*', databaseMiddleware(db, queries))
hydra.use('*', hydraMiddleware)

hydra.post('/login', zValidator('json', initiateLoginSchema), async c => {
  const { db: dbCtx, logger, hydra: hydraAdmin } = c.var
  const input = c.req.valid('json')
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? null
  const userAgent = c.req.header('user-agent') ?? null

  const result = await Effect.runPromise(
    Effect.match(initiateLogin({ ...dbCtx, logger, hydra: hydraAdmin })({ ...input, ip, userAgent }), {
      onFailure: err => ({ ok: false as const, error: err.message }),
      onSuccess: attempt => ({ ok: true as const, attempt }),
    }),
  )

  if (!result.ok) {
    logger.warn({ error: result.error }, 'Hydra login initiation failed')
    return c.json({ message: ERROR, error: result.error }, 400)
  }

  return c.json({ message: SUCCESS, data: result.attempt }, 201)
})

hydra.post('/login/complete', zValidator('json', completeLoginSchema), async c => {
  const { db: dbCtx, logger, hydra: hydraAdmin } = c.var
  const input = c.req.valid('json')

  const result = await Effect.runPromise(
    Effect.match(completeLogin({ ...dbCtx, logger, hydra: hydraAdmin })(input), {
      onFailure: err => ({ ok: false as const, error: err.message }),
      onSuccess: redirectTo => ({ ok: true as const, redirectTo }),
    }),
  )

  if (!result.ok) {
    logger.warn({ error: result.error }, 'Hydra login completion failed')
    return c.json({ message: ERROR, error: result.error }, 400)
  }

  return c.json({ message: SUCCESS, data: { redirect_to: result.redirectTo } })
})

hydra.get('/consent', zValidator('query', consentSchema), async c => {
  const { db: dbCtx, logger, hydra: hydraAdmin } = c.var
  const input = c.req.valid('query')

  const result = await Effect.runPromise(
    Effect.match(handleConsent({ ...dbCtx, logger, hydra: hydraAdmin })(input), {
      onFailure: err => ({ ok: false as const, error: err.message }),
      onSuccess: redirectTo => ({ ok: true as const, redirectTo }),
    }),
  )

  if (!result.ok) {
    logger.warn({ error: result.error }, 'Hydra consent failed')
    return c.json({ message: ERROR, error: result.error }, 400)
  }

  const redirectTo = result.redirectTo
  if (!redirectTo) return c.json({ message: ERROR }, 500)
  return c.redirect(redirectTo)
})

export { hydra as hydraRoutes }
