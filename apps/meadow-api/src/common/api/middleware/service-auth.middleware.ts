import { createMiddleware } from 'hono/factory'

import {
  SERVICE_API_KEY_EXPIRED_ERROR,
  SERVICE_API_KEY_INVALID_ERROR,
  SERVICE_API_KEY_MISSING_ERROR,
  SERVICE_API_KEY_REVOKED_ERROR,
} from '../../constants/error.js'
import { parseServiceApiKey, verifyServiceApiKeySecret } from '../../crypto/serviceApiKey.js'
import { Env } from '../context.js'

export const serviceAuthMiddleware = createMiddleware<Env>(async (c, next): Promise<Response | void> => {
  const authorization = c.req.header('authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return c.json({ error: SERVICE_API_KEY_MISSING_ERROR }, 401)
  }

  const parsed = parseServiceApiKey(authorization.slice('Bearer '.length))
  if (!parsed) {
    return c.json({ error: SERVICE_API_KEY_INVALID_ERROR }, 401)
  }

  const { db, queries } = c.get('db')
  const serviceApiKey = await queries.getServiceApiKeyByPrefix(db)(parsed.keyPrefix)
  if (!serviceApiKey || !verifyServiceApiKeySecret(parsed.secret, serviceApiKey.secretHash)) {
    return c.json({ error: SERVICE_API_KEY_INVALID_ERROR }, 401)
  }

  if (serviceApiKey.status === 'revoked') {
    return c.json({ error: SERVICE_API_KEY_REVOKED_ERROR }, 401)
  }

  if (serviceApiKey.expiresAt && serviceApiKey.expiresAt < new Date()) {
    return c.json({ error: SERVICE_API_KEY_EXPIRED_ERROR }, 401)
  }

  await queries.updateServiceApiKeyById(db)(serviceApiKey.id, { lastUsedAt: new Date() })

  c.set('serviceKeyId', serviceApiKey.id)
  c.set('serviceName', serviceApiKey.serviceName)

  await next()
})
