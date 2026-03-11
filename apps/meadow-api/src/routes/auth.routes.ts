import { zValidator } from '@hono/zod-validator'
import { Effect } from 'effect'
import { deleteCookie, setCookie } from 'hono/cookie'
import { Hono } from 'hono'

import { Env } from '../common/api/context'
import { csrfMiddleware } from '../common/api/middleware/csrf.middleware'
import { databaseMiddleware } from '../common/api/middleware/database.middleware'
import { loggerContextMiddleware } from '../common/api/middleware/logger.middleware'
import { pinoHttpMiddleware } from '../common/api/middleware/http.middleware'
import { sessionMiddleware } from '../common/api/middleware/session.middleware'
import { createDatabaseConnection } from '../common/database/database'
import { queries } from '../common/database/queries/queries'
import { env } from '../common/config/env'
import { ERROR, SUCCESS } from '../common/constants/http'
import {
  insertSigninRequest,
  completeSignin,
  createSigninRequestSchema,
  completeSigninSchema,
} from '../modules/auth/index'

const db = createDatabaseConnection(env.DATABASE_URL)

const auth = new Hono<Env>()

auth.use('*', pinoHttpMiddleware())
auth.use('*', loggerContextMiddleware)
auth.use('*', databaseMiddleware(db, queries))

auth.post('/signin', zValidator('json', createSigninRequestSchema), async c => {
  const input = c.req.valid('json')
  const { db: dbCtx, logger } = c.var
  try {
    const request = await insertSigninRequest({ ...dbCtx, logger })(input)
    return c.json({ message: SUCCESS, data: { id: request.id, message: request.message } }, 201)
  } catch (err) {
    logger.error({ err }, 'Failed to create signin request')
    return c.json({ message: ERROR }, 500)
  }
})

auth.post('/signin/:id/complete', zValidator('json', completeSigninSchema), async c => {
  const id = c.req.param('id')
  const input = c.req.valid('json')
  const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() ?? null
  const userAgent = c.req.header('user-agent') ?? null
  const { db: dbCtx, logger } = c.var

  const result = await Effect.runPromise(
    Effect.match(completeSignin({ ...dbCtx, logger })({ id, ...input, ip, userAgent }), {
      onFailure: err => ({ ok: false as const, error: err.message }),
      onSuccess: session => ({ ok: true as const, session }),
    }),
  )

  if (!result.ok) {
    logger.warn({ error: result.error }, 'Signin failed')
    return c.json({ message: ERROR, error: result.error }, 401)
  }

  const session = result.session
  if (!session) return c.json({ message: ERROR }, 500)

  setCookie(c, 'meadow_session', session.id, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'Lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  })

  return c.json({ message: SUCCESS }, 200)
})

auth.get('/me', sessionMiddleware, async c => {
  const { db: dbCtx } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  const tenant = await dbCtx.queries.getTenantById(dbCtx.db)(tenantId)
  if (!tenant) return c.json({ message: ERROR }, 404)
  return c.json({ message: SUCCESS, data: tenant })
})

auth.post('/logout', csrfMiddleware, sessionMiddleware, async c => {
  const { db: dbCtx, logger } = c.var
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ message: ERROR }, 401)
  await dbCtx.queries.deleteSessionsByTenantId(dbCtx.db)(tenantId)
  deleteCookie(c, 'meadow_session', { path: '/' })
  logger.info({ tenantId }, 'Tenant logged out')
  return c.json({ message: SUCCESS })
})

export { auth as authRoutes }
