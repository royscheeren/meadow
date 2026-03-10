import { sql } from 'drizzle-orm'
import { createMiddleware } from 'hono/factory'

import { UNAUTHORIZED_ERROR } from '../../constants/error.js'
import { withTenantRls } from '../../database/database.js'
import { Env } from '../context.js'

export const rlsMiddleware = createMiddleware<Env>(async (c, next) => {
  const tenantId = c.get('tenantId')

  if (!tenantId) {
    return c.json({ error: UNAUTHORIZED_ERROR }, 401)
  }

  const dbCtx = c.get('db')
  await withTenantRls(dbCtx.db, tenantId, async (tx) => {
    await tx.execute(sql.raw('set local role "meadow_rls"'))
    c.set('db', { ...dbCtx, db: tx })
    await next()
  })
})
