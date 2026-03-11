import { getCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'

import { INVALID_ORIGIN_ERROR } from '../../constants/error'
import { isAllowedOrigin } from '../../utils/origin'
import { Env } from '../context'

const UNSAFE_METHODS = new Set(['POST', 'PATCH', 'DELETE'])

export const csrfMiddleware = createMiddleware<Env>(async (c, next): Promise<Response | void> => {
  if (!UNSAFE_METHODS.has(c.req.method)) {
    await next()
    return
  }

  const sessionId = getCookie(c, 'meadow_session')
  if (!sessionId) {
    await next()
    return
  }

  const origin = c.req.header('origin')
  if (!origin || !isAllowedOrigin(origin)) {
    return c.json({ error: INVALID_ORIGIN_ERROR }, 403)
  }

  await next()
})
