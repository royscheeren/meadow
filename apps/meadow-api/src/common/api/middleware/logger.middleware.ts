import { createMiddleware } from 'hono/factory'

import mainLogger from '../../logging/logger.js'
import { Env } from '../context.js'

export const loggerContextMiddleware = createMiddleware<Env>(async (c, next) => {
  c.set('logger', mainLogger)
  await next()
})
