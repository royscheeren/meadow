import { sql } from 'drizzle-orm'
import { createMiddleware } from 'hono/factory'

import { UNAUTHORIZED_ERROR } from '../../constants/error'
import { withTenantRls } from '../../database/database'
import { Env } from '../context'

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
