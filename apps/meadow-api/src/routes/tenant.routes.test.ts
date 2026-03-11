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
  updateTenantProfile: vi.fn(),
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

vi.mock('../modules/tenant/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/tenant/index')>('../modules/tenant/index')

  return {
    ...actual,
    getTenantById: mocks.getTenantById,
    updateTenantProfile: mocks.updateTenantProfile,
  }
})

import { tenantRoutes } from './tenant.routes'

const createApp = () => {
  const app = new Hono()
  app.route('/tenants', tenantRoutes)
  return app
}

describe('tenantRoutes', () => {
  beforeEach(() => {
    mocks.tenantId = 'tenant-1'
    mocks.getTenantById.mockReset().mockImplementation(() => async () => ({ id: 'tenant-1' }))
    mocks.updateTenantProfile.mockReset().mockImplementation(() => async () => ({ id: 'tenant-1', name: 'Updated Tenant' }))
  })

  it('returns 403 when a tenant requests another tenant profile', async () => {
    const app = createApp()

    const res = await app.request('/tenants/tenant-2')

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('returns 404 when the tenant record is missing', async () => {
    const app = createApp()
    mocks.getTenantById.mockImplementation(() => async () => null)

    const res = await app.request('/tenants/tenant-1')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('updates the tenant profile', async () => {
    const app = createApp()

    const res = await app.request('/tenants/tenant-1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Updated Tenant',
        metadata: {
          email: 'tenant@example.com',
        },
      }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'tenant-1', name: 'Updated Tenant' },
    })
  })
})
