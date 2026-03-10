import { Hono } from 'hono'
import { describe, expect, it, vi } from 'vitest'

import { hashServiceApiKeySecret } from '../../crypto/serviceApiKey.js'
import type { Env } from '../context.js'
import { serviceAuthMiddleware } from './service-auth.middleware.js'

const buildApp = ({
  serviceApiKey,
  updateResult,
}: {
  serviceApiKey: {
    id: string
    serviceName: 'harbour' | 'gatehouse' | 'wallet'
    secretHash: string
    status: 'active' | 'rotating' | 'revoked'
    expiresAt: Date | null
  } | null
  updateResult?: unknown
}) => {
  const getServiceApiKeyByPrefix = vi.fn().mockReturnValue(
    vi.fn().mockResolvedValue(serviceApiKey),
  )
  const updateServiceApiKeyById = vi.fn().mockReturnValue(
    vi.fn().mockResolvedValue(updateResult ?? serviceApiKey),
  )

  const app = new Hono<Env>()
  app.use('*', async (c, next) => {
    c.set('db', {
      db: {} as never,
      queries: {
        getServiceApiKeyByPrefix,
        updateServiceApiKeyById,
      } as never,
    })
    await next()
  })
  app.use('*', serviceAuthMiddleware)
  app.get('/', c =>
    c.json({
      serviceName: c.get('serviceName'),
      serviceKeyId: c.get('serviceKeyId'),
    }),
  )

  return { app, getServiceApiKeyByPrefix, updateServiceApiKeyById }
}

describe('serviceAuthMiddleware', () => {
  it('rejects requests without a bearer token', async () => {
    const { app } = buildApp({ serviceApiKey: null })

    const res = await app.request('/')

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Service API key is required' })
  })

  it('rejects malformed service keys', async () => {
    const { app } = buildApp({ serviceApiKey: null })

    const res = await app.request('/', {
      headers: { authorization: 'Bearer not-a-service-key' },
    })

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Service API key is invalid' })
  })

  it('rejects revoked service keys', async () => {
    const secretHash = hashServiceApiKeySecret('secret')
    const { app } = buildApp({
      serviceApiKey: {
        id: 'key-1',
        serviceName: 'wallet',
        secretHash,
        status: 'revoked',
        expiresAt: null,
      },
    })

    const res = await app.request('/', {
      headers: { authorization: 'Bearer msk_development_wallet_1234abcd.secret' },
    })

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Service API key is revoked' })
  })

  it('rejects expired service keys', async () => {
    const secretHash = hashServiceApiKeySecret('secret')
    const { app } = buildApp({
      serviceApiKey: {
        id: 'key-1',
        serviceName: 'wallet',
        secretHash,
        status: 'active',
        expiresAt: new Date('2020-01-01T00:00:00.000Z'),
      },
    })

    const res = await app.request('/', {
      headers: { authorization: 'Bearer msk_development_wallet_1234abcd.secret' },
    })

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Service API key has expired' })
  })

  it('sets service context and updates lastUsedAt for valid service keys', async () => {
    const secretHash = hashServiceApiKeySecret('secret')
    const { app, updateServiceApiKeyById } = buildApp({
      serviceApiKey: {
        id: 'key-1',
        serviceName: 'harbour',
        secretHash,
        status: 'active',
        expiresAt: null,
      },
    })

    const res = await app.request('/', {
      headers: { authorization: 'Bearer msk_development_harbour_1234abcd.secret' },
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      serviceName: 'harbour',
      serviceKeyId: 'key-1',
    })
    expect(updateServiceApiKeyById).toHaveBeenCalled()
  })
})
