import { Effect } from 'effect'
import { Hono } from 'hono'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  hydra: { mocked: true },
  initiateLogin: vi.fn(),
  completeLogin: vi.fn(),
  handleConsent: vi.fn(),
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

vi.mock('../common/api/middleware/hydra.middleware', () => ({
  hydraMiddleware: async (c: { set: (key: 'hydra', value: unknown) => void }, next: () => Promise<void>) => {
    c.set('hydra', mocks.hydra)
    await next()
  },
}))

vi.mock('../modules/hydra/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/hydra/index')>('../modules/hydra/index')

  return {
    ...actual,
    initiateLogin: mocks.initiateLogin,
    completeLogin: mocks.completeLogin,
    handleConsent: mocks.handleConsent,
  }
})

import { hydraRoutes } from './hydra.routes'

const ethereumAddress = '0x1111111111111111111111111111111111111111'

const createApp = () => {
  const app = new Hono()
  app.route('/hydra', hydraRoutes)
  return app
}

describe('hydraRoutes', () => {
  beforeEach(() => {
    mocks.logger.info.mockReset()
    mocks.logger.warn.mockReset()
    mocks.logger.error.mockReset()
    mocks.initiateLogin.mockReset().mockImplementation(() => () =>
      Effect.succeed({
        id: 'attempt-1',
      }),
    )
    mocks.completeLogin.mockReset().mockImplementation(() => () => Effect.succeed('https://client.example.com/callback'))
    mocks.handleConsent.mockReset().mockImplementation(() => () => Effect.succeed('https://hydra.example.com/consent'))
  })

  it('returns 400 when login initiation fails', async () => {
    const app = createApp()
    mocks.initiateLogin.mockImplementation(() => () => Effect.fail(new Error('Unknown login challenge')))

    const res = await app.request('/hydra/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.10',
        'user-agent': 'vitest',
      },
      body: JSON.stringify({ login_challenge: 'challenge-1' }),
    })

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ message: 'Error', error: 'Unknown login challenge' })
    expect(mocks.logger.warn).toHaveBeenCalledWith({ error: 'Unknown login challenge' }, 'Hydra login initiation failed')
  })

  it('returns login completion redirects in the response body', async () => {
    const app = createApp()

    const res = await app.request('/hydra/login/complete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        login_challenge: 'challenge-1',
        ethereumAddress,
      }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { redirect_to: 'https://client.example.com/callback' },
    })
  })

  it('redirects successful consent requests', async () => {
    const app = createApp()

    const res = await app.request('/hydra/consent?consent_challenge=challenge-1')

    expect(res.status).toBe(302)
    expect(res.headers.get('location')).toBe('https://hydra.example.com/consent')
  })
})
