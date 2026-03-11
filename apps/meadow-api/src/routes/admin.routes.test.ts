import { Hono } from 'hono'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
  updateTenantById: vi.fn(),
  getAdminTenantById: vi.fn(),
  getAllTenants: vi.fn(),
  updateAdminTenantProfile: vi.fn(),
  transitionTenant: vi.fn(),
  createServiceApiKey: vi.fn(),
  rotateServiceApiKey: vi.fn(),
  revokeServiceApiKey: vi.fn(),
  createTenantEntitlement: vi.fn(),
  updateTenantEntitlement: vi.fn(),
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
  databaseMiddleware: vi.fn(
    () => async (c: { set: (key: 'db', value: unknown) => void }, next: () => Promise<void>) => {
      c.set('db', {
        db: {},
        queries: {
          updateTenantById: mocks.updateTenantById,
        },
      })
      await next()
    },
  ),
}))

vi.mock('../common/api/middleware/session.middleware', () => ({
  sessionMiddleware: async (_c: unknown, next: () => Promise<void>) => {
    await next()
  },
}))

vi.mock('../common/api/middleware/admin.middleware', () => ({
  adminMiddleware: async (_c: unknown, next: () => Promise<void>) => {
    await next()
  },
}))

vi.mock('../modules/authz/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/authz/index')>('../modules/authz/index')

  return {
    ...actual,
    createServiceApiKey: mocks.createServiceApiKey,
    rotateServiceApiKey: mocks.rotateServiceApiKey,
    revokeServiceApiKey: mocks.revokeServiceApiKey,
    createTenantEntitlement: mocks.createTenantEntitlement,
    updateTenantEntitlement: mocks.updateTenantEntitlement,
  }
})

vi.mock('../modules/tenant/index', async () => {
  const actual = await vi.importActual<typeof import('../modules/tenant/index')>('../modules/tenant/index')

  return {
    ...actual,
    getAdminTenantById: mocks.getAdminTenantById,
    getAllTenants: mocks.getAllTenants,
    updateAdminTenantProfile: mocks.updateAdminTenantProfile,
    transitionTenant: mocks.transitionTenant,
  }
})

import { adminRoutes } from './admin.routes'

const createApp = () => {
  const app = new Hono()
  app.route('/admin', adminRoutes)
  return app
}

describe('adminRoutes', () => {
  beforeEach(() => {
    mocks.logger.info.mockReset()
    mocks.logger.warn.mockReset()
    mocks.logger.error.mockReset()
    mocks.updateTenantById.mockReset().mockReturnValue(vi.fn().mockResolvedValue(undefined))
    mocks.getAdminTenantById.mockReset().mockImplementation(() => async () => null)
    mocks.getAllTenants.mockReset().mockImplementation(() => async () => [])
    mocks.updateAdminTenantProfile.mockReset().mockImplementation(() => async () => ({ ok: false, code: 'not_found' }))
    mocks.transitionTenant.mockReset().mockImplementation(() => async () => ({ ok: false, code: 'not_found' }))
    mocks.createServiceApiKey.mockReset().mockImplementation(() => async () => ({
      id: 'key-1',
      keyPrefix: 'msk_test_wallet_1234abcd',
    }))
    mocks.rotateServiceApiKey.mockReset().mockImplementation(() => async () => null)
    mocks.revokeServiceApiKey.mockReset().mockImplementation(() => async () => ({
      id: 'key-1',
      status: 'revoked',
    }))
    mocks.createTenantEntitlement.mockReset().mockImplementation(() => async () => ({
      id: 'ent-1',
      tenantId: 'tenant-1',
    }))
    mocks.updateTenantEntitlement.mockReset().mockImplementation(() => async () => null)
  })

  it('returns 404 when admin tenant detail cannot find the target tenant', async () => {
    const app = createApp()

    const res = await app.request('/admin/tenants/tenant-1')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('updates tenant profile details', async () => {
    const app = createApp()
    mocks.updateAdminTenantProfile.mockImplementation(() => async () => ({
      ok: true,
      data: {
        id: 'tenant-1',
        name: 'Tenant One',
      },
    }))

    const res = await app.request('/admin/tenants/tenant-1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Tenant One',
        metadata: { email: 'tenant@example.com' },
      }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'tenant-1', name: 'Tenant One' },
    })
  })

  it('returns 404 when tenant transitions miss the target tenant', async () => {
    const app = createApp()

    const res = await app.request('/admin/tenants/tenant-1/transitions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'approve' }),
    })

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('transitions tenant lifecycle states', async () => {
    const app = createApp()
    mocks.transitionTenant.mockImplementation(() => async () => ({
      ok: true,
      data: {
        id: 'tenant-1',
        status: 'suspended',
      },
    }))

    const res = await app.request('/admin/tenants/tenant-1/transitions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'suspend' }),
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'tenant-1', status: 'suspended' },
    })
  })

  it('returns 403 when mutating a protected admin tenant', async () => {
    const app = createApp()
    mocks.transitionTenant.mockImplementation(() => async () => ({ ok: false, code: 'protected_admin' }))

    const res = await app.request('/admin/tenants/admin-tenant/transitions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'archive' }),
    })

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('returns 409 for invalid tenant lifecycle transitions', async () => {
    const app = createApp()
    mocks.transitionTenant.mockImplementation(() => async () => ({ ok: false, code: 'invalid_transition' }))

    const res = await app.request('/admin/tenants/tenant-1/transitions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'archive' }),
    })

    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('creates service keys', async () => {
    const app = createApp()

    const res = await app.request('/admin/service-keys', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        serviceName: 'wallet',
        environment: 'sandbox',
        expiresAt: null,
        metadata: { owner: 'ops' },
      }),
    })

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'key-1', keyPrefix: 'msk_test_wallet_1234abcd' },
    })
  })

  it('rejects admin mutations when a session-backed request has no allowed origin', async () => {
    const app = createApp()

    const res = await app.request('/admin/service-keys', {
      method: 'POST',
      headers: {
        cookie: 'meadow_session=session-1',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        serviceName: 'wallet',
        environment: 'sandbox',
      }),
    })

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'Origin is not allowed' })
    expect(mocks.createServiceApiKey).not.toHaveBeenCalled()
  })

  it('allows admin mutations from an approved local development origin', async () => {
    const app = createApp()

    const res = await app.request('/admin/service-keys', {
      method: 'POST',
      headers: {
        cookie: 'meadow_session=session-1',
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        serviceName: 'wallet',
        environment: 'sandbox',
        expiresAt: null,
        metadata: { owner: 'ops' },
      }),
    })

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'key-1', keyPrefix: 'msk_test_wallet_1234abcd' },
    })
    expect(mocks.createServiceApiKey).toHaveBeenCalledOnce()
  })

  it('returns 404 when service key rotation cannot find the key', async () => {
    const app = createApp()

    const res = await app.request('/admin/service-keys/key-1/rotate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ expiresAt: null, metadata: null }),
    })

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })

  it('revokes service keys', async () => {
    const app = createApp()

    const res = await app.request('/admin/service-keys/key-1/revoke', {
      method: 'POST',
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'key-1', status: 'revoked' },
    })
  })

  it('creates tenant entitlements', async () => {
    const app = createApp()

    const res = await app.request('/admin/tenants/tenant-1/entitlements', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        serviceName: 'wallet',
        productCode: 'wallet_core',
        effect: 'allow',
        status: 'active',
        startsAt: null,
        expiresAt: null,
        metadata: null,
      }),
    })

    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({
      message: 'Success',
      data: { id: 'ent-1', tenantId: 'tenant-1' },
    })
  })

  it('returns 404 when entitlement updates miss the target record', async () => {
    const app = createApp()

    const res = await app.request('/admin/tenants/tenant-1/entitlements/ent-1', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'inactive' }),
    })

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ message: 'Error' })
  })
})
