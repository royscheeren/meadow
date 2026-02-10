import { createMiddleware } from 'hono/factory'

import { createHydraAdmin } from '../../hydra/client.js'
import { env } from '../../config/env.js'
import { Env } from '../context.js'

const hydraAdmin = createHydraAdmin(env.HYDRA_ADMIN_URL)

export const hydraMiddleware = createMiddleware<Env>(async (c, next) => {
  c.set('hydra', hydraAdmin)
  await next()
})
