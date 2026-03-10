import { createMiddleware } from 'hono/factory'

import mainLogger from '../../logging/logger'
import { Env } from '../context'

export const loggerContextMiddleware = createMiddleware<Env>(async (c, next) => {
  c.set('logger', mainLogger)
  await next()
})
