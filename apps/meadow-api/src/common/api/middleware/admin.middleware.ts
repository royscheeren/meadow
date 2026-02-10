import { createMiddleware } from 'hono/factory'

import { UNAUTHORIZED_ERROR } from '../../constants/error.js'
import { Env } from '../context.js'

export const adminMiddleware = createMiddleware<Env>(async (c, next): Promise<Response | void> => {
  const userId = c.get('userId')

  if (!userId) {
    return c.json({ error: UNAUTHORIZED_ERROR }, 401)
  }

  const { db, queries } = c.get('db')
  const user = await queries.getUserById(db)(userId)

  if (!user || user.type !== 'god') {
    return c.json({ error: UNAUTHORIZED_ERROR }, 403)
  }

  await next()
})
