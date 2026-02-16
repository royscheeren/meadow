import { sql } from 'drizzle-orm'
import { createMiddleware } from 'hono/factory'

import { UNAUTHORIZED_ERROR } from '../../constants/error.js'
import { Env } from '../context.js'

export const rlsMiddleware = createMiddleware<Env>(async (c, next) => {
  const tenantId = c.get('tenantId')

  if (!tenantId) {
    return c.json({ error: UNAUTHORIZED_ERROR }, 401)
  }

  const { db } = c.get('db')
  await db.transaction(async tx => {
    await tx.execute(sql`SELECT set_config('app.tenant_id', ${tenantId}, true)`)
    c.set('rlsDb', tx)
    await next()
  })
})
