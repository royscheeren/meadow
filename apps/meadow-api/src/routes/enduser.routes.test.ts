import { Hono } from 'hono'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  tenantId: undefined as string | undefined,
  getAllUsers: vi.fn(),
  getUserById: vi.fn(),
  updateUserStatus: vi.fn(),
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

vi.mock('../modules/endUser/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/endUser/index')>('../modules/endUser/index')

  return {
    ...actual,
    getAllUsers: mocks.getAllUsers,
    getUserById: mocks.getUserById,
    updateUserStatus: mocks.updateUserStatus,
  }
})

import { endUserRoutes } from './enduser.routes'

const createApp = () => {
  const app = new Hono()
  app.route('/users', endUserRoutes)
  return app
}

describe('endUserRoutes', () => {
  beforeEach(() => {
    mocks.tenantId = 'tenant-1'
    mocks.getAllUsers.mockReset().mockImplementation(() => async () => [{ id: 'user-1' }])
    mocks.getUserById.mockReset().mockImplementation(() => async () => ({ id: 'user-1' }))
    mocks.updateUserStatus.mockReset().mockImplementation(() => async () => ({ id: 'user-1', status: 'blocked' }))
  })

  it('returns 400 when environmentId is missing from list requests', async () => {
    const app = createApp()

    const res = await app.request('/users')

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ message: 'environmentId query param required' })
  })

  it('returns 404 when the requested user does not exist', async () => {
    const app = createApp()
    mocks.getUserById.mockImplementation(() => async () => null)

    const res = await app.request('/users/user-404?environmentId=env-1')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('updates user status', async () => {
    const app = createApp()

    const res = await app.request('/users/user-1/status?environmentId=env-1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'blocked' }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'user-1', status: 'blocked' },
    })
  })
})
