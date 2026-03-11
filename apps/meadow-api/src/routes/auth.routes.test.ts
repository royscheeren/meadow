import { Effect } from 'effect'
import { Hono } from 'hono'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  tenantId: undefined as string | undefined,
  getTenantById: vi.fn(),
  deleteSessionsByTenantId: vi.fn(),
  insertSigninRequest: vi.fn(),
  completeSignin: vi.fn(),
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
    NODE_ENV: 'test',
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
    c.set('db', {
      db: {},
      queries: {
        getTenantById: mocks.getTenantById,
        deleteSessionsByTenantId: mocks.deleteSessionsByTenantId,
      },
    })
    await next()
  }),
}))

vi.mock('../common/api/middleware/session.middleware', () => ({
  sessionMiddleware: async (c: { set: (key: 'tenantId', value: string) => void }, next: () => Promise<void>) => {
    if (mocks.tenantId) c.set('tenantId', mocks.tenantId)
    await next()
  },
}))

vi.mock('../modules/auth/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/auth/index')>('../modules/auth/index')

  return {
    ...actual,
    insertSigninRequest: mocks.insertSigninRequest,
    completeSignin: mocks.completeSignin,
  }
})

import { authRoutes } from './auth.routes'

const ethereumAddress = '0x1111111111111111111111111111111111111111'

const createApp = () => {
  const app = new Hono()
  app.route('/auth', authRoutes)
  return app
}

describe('authRoutes', () => {
  beforeEach(() => {
    mocks.tenantId = undefined
    mocks.logger.info.mockReset()
    mocks.logger.warn.mockReset()
    mocks.logger.error.mockReset()
    mocks.getTenantById.mockReset().mockReturnValue(vi.fn().mockResolvedValue(undefined))
    mocks.deleteSessionsByTenantId.mockReset().mockReturnValue(vi.fn().mockResolvedValue(undefined))
    mocks.insertSigninRequest.mockReset().mockImplementation(() => async () => ({
      id: 'signin-1',
      message: 'Sign this message',
    }))
    mocks.completeSignin.mockReset().mockImplementation(() => () =>
      Effect.succeed({
        id: 'session-1',
      }),
    )
  })

  it('creates signin requests', async () => {
    const app = createApp()

    const res = await app.request('/auth/signin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ethereumAddress }),
    })

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'signin-1', message: 'Sign this message' },
    })
    expect(mocks.insertSigninRequest).toHaveBeenCalledOnce()
  })

  it('returns 401 when signin completion fails', async () => {
    const app = createApp()

    mocks.completeSignin.mockImplementation(() => () => Effect.fail(new Error('Invalid signature')))

    const res = await app.request('/auth/signin/signin-1/complete', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.5, 10.0.0.1',
        'user-agent': 'vitest',
      },
      body: JSON.stringify({ ethereumAddress, signature: 'signed-value' }),
    })

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ message: 'Error', error: 'Invalid signature' })
    expect(mocks.logger.warn).toHaveBeenCalledWith({ error: 'Invalid signature' }, 'Signin failed')
  })

  it('sets the session cookie after successful signin completion', async () => {
    const app = createApp()
    const completeSigninHandler = vi.fn(() =>
      Effect.succeed({
        id: 'session-42',
      }),
    )

    mocks.completeSignin.mockReturnValue(completeSigninHandler)

    const res = await app.request('/auth/signin/signin-1/complete', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.8',
        'user-agent': 'vitest-agent',
      },
      body: JSON.stringify({ ethereumAddress, signature: 'signed-value' }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ message: 'Success' })
    expect(completeSigninHandler).toHaveBeenCalledWith({
      id: 'signin-1',
      ethereumAddress,
      signature: 'signed-value',
      ip: '198.51.100.8',
      userAgent: 'vitest-agent',
    })
    expect(res.headers.get('set-cookie')).toContain('meadow_session=session-42')
  })

  it('returns 404 when the authenticated tenant cannot be found', async () => {
    const app = createApp()
    mocks.tenantId = 'tenant-1'

    const res = await app.request('/auth/me')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('clears all tenant sessions on logout', async () => {
    const app = createApp()
    mocks.tenantId = 'tenant-1'

    const res = await app.request('/auth/logout', {
      method: 'POST',
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ message: 'Success' })
    expect(mocks.deleteSessionsByTenantId).toHaveBeenCalledOnce()
    expect(mocks.logger.info).toHaveBeenCalledWith({ tenantId: 'tenant-1' }, 'Tenant logged out')
    expect(res.headers.get('set-cookie')).toContain('meadow_session=')
  })

  it('rejects logout when a session-backed request has no allowed origin', async () => {
    const app = createApp()
    mocks.tenantId = 'tenant-1'

    const res = await app.request('/auth/logout', {
      method: 'POST',
      headers: {
        cookie: 'meadow_session=session-1',
      },
    })

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'Origin is not allowed' })
    expect(mocks.deleteSessionsByTenantId).not.toHaveBeenCalled()
  })

  it('allows logout from an approved local development origin', async () => {
    const app = createApp()
    mocks.tenantId = 'tenant-1'

    const res = await app.request('/auth/logout', {
      method: 'POST',
      headers: {
        cookie: 'meadow_session=session-1',
        origin: 'http://localhost:3000',
      },
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ message: 'Success' })
    expect(mocks.deleteSessionsByTenantId).toHaveBeenCalledOnce()
  })
})
