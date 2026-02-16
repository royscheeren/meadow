import { getCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'

import { UNAUTHORIZED_ERROR, SESSION_NOT_FOUND_ERROR, SESSION_EXPIRED_ERROR } from '../../constants/error.js'
import { Env } from '../context.js'

export const sessionMiddleware = createMiddleware<Env>(async (c, next): Promise<Response | void> => {
  const sessionId = getCookie(c, 'meadow_session')

  if (!sessionId) {
    return c.json({ error: UNAUTHORIZED_ERROR }, 401)
  }

  const { db, queries } = c.get('db')
  const session = await queries.getSessionById(db)(sessionId)

  if (!session) {
    return c.json({ error: SESSION_NOT_FOUND_ERROR }, 401)
  }

  if (session.expiresAt < new Date()) {
    return c.json({ error: SESSION_EXPIRED_ERROR }, 401)
  }

  c.set('tenantId', session.tenantId)
  await next()
})
