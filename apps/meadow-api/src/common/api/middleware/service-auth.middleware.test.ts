import { Hono } from 'hono'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { hashServiceApiKeySecret } from '../../crypto/serviceApiKey'
import type { Env } from '../context'
import { serviceAuthMiddleware } from './service-auth.middleware'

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
    rotatedAt?: Date | null
    metadata?: Record<string, unknown> | null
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
  afterEach(() => {
    vi.useRealTimers()
  })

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

  it('continues to accept rotating service keys during overlap', async () => {
    const secretHash = hashServiceApiKeySecret('secret')
    const { app, updateServiceApiKeyById } = buildApp({
      serviceApiKey: {
        id: 'key-1',
        serviceName: 'wallet',
        secretHash,
        status: 'rotating',
        expiresAt: null,
        rotatedAt: new Date('2026-03-11T15:00:00.000Z'),
        metadata: { rotationGraceExpiresAt: '2026-03-11T15:05:00.000Z' },
      },
    })

    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-11T15:02:00.000Z'))

    const res = await app.request('/', {
      headers: { authorization: 'Bearer msk_development_wallet_1234abcd.secret' },
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      serviceName: 'wallet',
      serviceKeyId: 'key-1',
    })
    expect(updateServiceApiKeyById).toHaveBeenCalled()
  })

  it('revokes rotating service keys after the grace window elapses', async () => {
    const secretHash = hashServiceApiKeySecret('secret')
    const { app, updateServiceApiKeyById } = buildApp({
      serviceApiKey: {
        id: 'key-1',
        serviceName: 'wallet',
        secretHash,
        status: 'rotating',
        expiresAt: null,
        rotatedAt: new Date('2026-03-11T15:00:00.000Z'),
        metadata: { rotationGraceExpiresAt: '2026-03-11T15:05:00.000Z' },
      },
    })

    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-11T15:06:00.000Z'))

    const res = await app.request('/', {
      headers: { authorization: 'Bearer msk_development_wallet_1234abcd.secret' },
    })

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Service API key is revoked' })
    const updateCall = updateServiceApiKeyById.mock.results[0]?.value as ReturnType<typeof vi.fn>
    expect(updateCall).toHaveBeenCalledWith(
      'key-1',
      expect.objectContaining({ status: 'revoked' }),
    )
  })
})
