import { Hono } from 'hono'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  serviceName: undefined as 'harbour' | 'gatehouse' | 'wallet' | undefined,
  checkAuthorization: vi.fn(),
}))

vi.mock('../common/database/database', () => ({
  createDatabaseConnection: vi.fn(() => ({ mocked: true })),
}))

vi.mock('../common/database/queries/queries', () => ({
  queries: {},
}))

vi.mock('../common/config/env', () => ({
  env: {
    DATABASE_URL: 'postgres://example.test/meadow',
  },
}))

vi.mock('../common/api/middleware/http.middleware', () => ({
  pinoHttpMiddleware: vi.fn(() => async (_c: unknown, next: () => Promise<void>) => {
    await next()
  }),
}))

vi.mock('../common/api/middleware/logger.middleware', () => ({
  loggerContextMiddleware: async (c: { set: (key: 'logger', value: unknown) => void }, next: () => Promise<void>) => {
    c.set('logger', mocks.logger)
    await next()
  },
}))

vi.mock('../common/api/middleware/database.middleware', () => ({
  databaseMiddleware: vi.fn(() => async (c: { set: (key: 'db', value: unknown) => void }, next: () => Promise<void>) => {
    c.set('db', { db: {}, queries: {} })
    await next()
  }),
}))

vi.mock('../common/api/middleware/service-auth.middleware', () => ({
  serviceAuthMiddleware: async (
    c: { set: (key: 'serviceName', value: 'harbour' | 'gatehouse' | 'wallet') => void },
    next: () => Promise<void>,
  ) => {
    if (mocks.serviceName) c.set('serviceName', mocks.serviceName)
    await next()
  },
}))

vi.mock('../modules/authz/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/authz/index')>('../modules/authz/index')

  return {
    ...actual,
    checkAuthorization: mocks.checkAuthorization,
  }
})

import { authzRoutes } from './authz.routes'

const createApp = () => {
  const app = new Hono()
  app.route('/authz', authzRoutes)
  return app
}

describe('authzRoutes', () => {
  beforeEach(() => {
    mocks.serviceName = 'wallet'
    mocks.checkAuthorization.mockReset().mockImplementation(() => async () => ({
      allow: true,
      reason: 'allowed_by_product',
      cacheTtlSeconds: 60,
    }))
  })

  it('returns 401 when no service identity is present', async () => {
    const app = createApp()
    mocks.serviceName = undefined

    const res = await app.request('/authz/check', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
        service: 'wallet',
        productCode: 'wallet_core',
      }),
    })

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('returns authorization decisions', async () => {
    const app = createApp()

    const res = await app.request('/authz/check', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
        service: 'wallet',
        productCode: 'wallet_core',
      }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: {
        allow: true,
        reason: 'allowed_by_product',
        cacheTtlSeconds: 60,
      },
    })
  })
})
