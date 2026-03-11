import { createMiddleware } from 'hono/factory'

import {
  SERVICE_API_KEY_EXPIRED_ERROR,
  SERVICE_API_KEY_INVALID_ERROR,
  SERVICE_API_KEY_MISSING_ERROR,
  SERVICE_API_KEY_REVOKED_ERROR,
} from '../../constants/error'
import { parseServiceApiKey, verifyServiceApiKeySecret } from '../../crypto/serviceApiKey'
import { DEFAULT_ROTATING_KEY_GRACE_PERIOD_SECONDS } from '../../../modules/authz/authz'
import { Env } from '../context'

const getRotatingCutoff = (serviceApiKey: {
  rotatedAt: Date | null
  metadata: Record<string, unknown> | null
}) => {
  const raw = serviceApiKey.metadata?.rotationGraceExpiresAt
  if (typeof raw === 'string') {
    const parsed = new Date(raw)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }

  if (!serviceApiKey.rotatedAt) return null

  return new Date(serviceApiKey.rotatedAt.getTime() + DEFAULT_ROTATING_KEY_GRACE_PERIOD_SECONDS * 1000)
}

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

  if (serviceApiKey.status === 'rotating') {
    const cutoff = getRotatingCutoff(serviceApiKey)
    if (cutoff && cutoff <= new Date()) {
      await queries.updateServiceApiKeyById(db)(serviceApiKey.id, {
        status: 'revoked',
        rotatedAt: serviceApiKey.rotatedAt ?? new Date(),
      })
      return c.json({ error: SERVICE_API_KEY_REVOKED_ERROR }, 401)
    }
  }

  if (serviceApiKey.expiresAt && serviceApiKey.expiresAt < new Date()) {
    return c.json({ error: SERVICE_API_KEY_EXPIRED_ERROR }, 401)
  }

  await queries.updateServiceApiKeyById(db)(serviceApiKey.id, { lastUsedAt: new Date() })

  c.set('serviceKeyId', serviceApiKey.id)
  c.set('serviceName', serviceApiKey.serviceName)

  await next()
})
