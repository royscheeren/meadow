import { Hono } from 'hono'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  tenantId: undefined as string | undefined,
  hydra: { mocked: true },
  getApplicationsByTenantId: vi.fn(),
  createApplication: vi.fn(),
  getApplicationById: vi.fn(),
  updateApplication: vi.fn(),
  deleteApplication: vi.fn(),
  createEnvironment: vi.fn(),
  updateEnvironment: vi.fn(),
  deleteEnvironment: vi.fn(),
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

vi.mock('../common/api/middleware/session.middleware', () => ({
  sessionMiddleware: async (c: { set: (key: 'tenantId', value: string) => void }, next: () => Promise<void>) => {
    if (mocks.tenantId) c.set('tenantId', mocks.tenantId)
    await next()
  },
}))

vi.mock('../common/api/middleware/rls.middleware', () => ({
  rlsMiddleware: async (_c: unknown, next: () => Promise<void>) => {
    await next()
  },
}))

vi.mock('../modules/application/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/application/index')>('../modules/application/index')

  return {
    ...actual,
    getApplicationsByTenantId: mocks.getApplicationsByTenantId,
    createApplication: mocks.createApplication,
    getApplicationById: mocks.getApplicationById,
    updateApplication: mocks.updateApplication,
    deleteApplication: mocks.deleteApplication,
    createEnvironment: mocks.createEnvironment,
    updateEnvironment: mocks.updateEnvironment,
    deleteEnvironment: mocks.deleteEnvironment,
  }
})

import { applicationRoutes } from './application.routes'

const createApp = () => {
  const app = new Hono()
  app.route('/applications', applicationRoutes)
  return app
}

describe('applicationRoutes', () => {
  beforeEach(() => {
    mocks.tenantId = 'tenant-1'
    mocks.getApplicationsByTenantId.mockReset().mockImplementation(() => async () => [{ id: 'app-1' }])
    mocks.createApplication.mockReset().mockImplementation(() => async () => ({ id: 'app-1' }))
    mocks.getApplicationById.mockReset().mockImplementation(() => async () => ({
      id: 'app-1',
      environments: [{ id: 'env-1' }],
    }))
    mocks.updateApplication.mockReset().mockImplementation(() => async () => ({ id: 'app-1', name: 'Renamed' }))
    mocks.deleteApplication.mockReset().mockImplementation(() => async () => ({ id: 'app-1' }))
    mocks.createEnvironment.mockReset().mockImplementation(() => async () => ({ id: 'env-1' }))
    mocks.updateEnvironment.mockReset().mockImplementation(() => async () => ({ id: 'env-1', scope: 'openid' }))
    mocks.deleteEnvironment.mockReset().mockImplementation(() => async () => ({ id: 'env-1' }))
  })

  it('returns 401 when no tenant context exists', async () => {
    const app = createApp()
    mocks.tenantId = undefined

    const res = await app.request('/applications')

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('returns 403 when application creation is denied', async () => {
    const app = createApp()
    mocks.createApplication.mockImplementation(() => async () => null)

    const res = await app.request('/applications', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Wallet App',
        redirectUris: ['https://example.com/callback'],
      }),
    })

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('returns 404 when the requested application does not exist', async () => {
    const app = createApp()
    mocks.getApplicationById.mockImplementation(() => async () => null)

    const res = await app.request('/applications/app-404')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('updates applications', async () => {
    const app = createApp()

    const res = await app.request('/applications/app-1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Renamed' }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'app-1', name: 'Renamed' },
    })
  })

  it('returns 404 when application deletion misses the target', async () => {
    const app = createApp()
    mocks.deleteApplication.mockImplementation(() => async () => null)

    const res = await app.request('/applications/app-1', {
      method: 'DELETE',
    })

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('returns application environments from the parent application lookup', async () => {
    const app = createApp()

    const res = await app.request('/applications/app-1/environments')

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: [{ id: 'env-1' }],
    })
  })

  it('returns 409 when environment creation conflicts', async () => {
    const app = createApp()
    mocks.createEnvironment.mockImplementation(() => async () => null)

    const res = await app.request('/applications/app-1/environments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'development' }),
    })

    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('returns 404 when environment updates miss the target', async () => {
    const app = createApp()
    mocks.updateEnvironment.mockImplementation(() => async () => null)

    const res = await app.request('/applications/app-1/environments/env-1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ scope: 'openid email' }),
    })

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('deletes environments', async () => {
    const app = createApp()

    const res = await app.request('/applications/app-1/environments/env-1', {
      method: 'DELETE',
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ message: 'Success' })
  })
})
