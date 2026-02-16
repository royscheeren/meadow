import { createMiddleware } from 'hono/factory'

import { UNAUTHORIZED_ERROR } from '../../constants/error.js'
import { Env } from '../context.js'

export const adminMiddleware = createMiddleware<Env>(async (c, next): Promise<Response | void> => {
  const tenantId = c.get('tenantId')

  if (!tenantId) {
    return c.json({ error: UNAUTHORIZED_ERROR }, 401)
  }

  const { db, queries } = c.get('db')
  const tenant = await queries.getTenantById(db)(tenantId)

  if (!tenant || tenant.type !== 'admin') {
    return c.json({ error: UNAUTHORIZED_ERROR }, 403)
  }

  await next()
})
