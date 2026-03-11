import { describe, expect, it, vi } from 'vitest'

import {
  checkAuthorization,
  createServiceApiKey,
  createTenantEntitlement,
  deleteTenantEntitlement,
  revokeServiceApiKey,
  rotateServiceApiKey,
  updateTenantEntitlement,
} from './authz'
import type { DatabaseQueries } from '../../common/database/queries/queries.types'

const createLogger = () => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}) as const

const createQueries = () =>
  ({
    getTenantById: vi.fn(),
    getTenantEntitlementsByService: vi.fn(),
    insertServiceApiKey: vi.fn(),
    getServiceApiKeyById: vi.fn(),
    updateServiceApiKeyById: vi.fn(),
    insertTenantEntitlement: vi.fn(),
    getTenantEntitlementById: vi.fn(),
    deleteTenantEntitlementById: vi.fn(),
    updateTenantEntitlementById: vi.fn(),
  }) as unknown as {
    getTenantById: ReturnType<typeof vi.fn>
    getTenantEntitlementsByService: ReturnType<typeof vi.fn>
    insertServiceApiKey: ReturnType<typeof vi.fn>
    getServiceApiKeyById: ReturnType<typeof vi.fn>
    updateServiceApiKeyById: ReturnType<typeof vi.fn>
    insertTenantEntitlement: ReturnType<typeof vi.fn>
    getTenantEntitlementById: ReturnType<typeof vi.fn>
    deleteTenantEntitlementById: ReturnType<typeof vi.fn>
    updateTenantEntitlementById: ReturnType<typeof vi.fn>
  }

const buildCtx = (queries: Partial<DatabaseQueries>, logger = createLogger()) => ({
  db: {} as never,
  queries: queries as DatabaseQueries,
  logger,
})

describe('authz service logic', () => {
  it('returns service_mismatch when a service asks about another service', async () => {
    const queries = createQueries()

    const result = await checkAuthorization(buildCtx(queries as unknown as Partial<DatabaseQueries>))('harbour', {
      tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
      service: 'wallet',
      productCode: 'wallet_core',
    })

    expect(result.allow).toBe(false)
    expect(result.reason).toBe('service_mismatch')
  })

  it('returns tenant_not_found when the tenant does not exist', async () => {
    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() => Promise.resolve(undefined))

    const result = await checkAuthorization(buildCtx(queries as unknown as Partial<DatabaseQueries>))('harbour', {
      tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
      service: 'harbour',
      productCode: 'harbour_core',
    })

    expect(result.allow).toBe(false)
    expect(result.reason).toBe('tenant_not_found')
  })

  it('returns tenant_not_approved when the tenant is not approved', async () => {
    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'tenant-1',
        status: 'pending',
        modifiedAt: new Date('2026-03-10T10:00:00.000Z'),
      }),
    )

    const result = await checkAuthorization(buildCtx(queries as unknown as Partial<DatabaseQueries>))('harbour', {
      tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
      service: 'harbour',
      productCode: 'harbour_core',
    })

    expect(result.allow).toBe(false)
    expect(result.reason).toBe('tenant_not_approved')
  })

  it('returns explicit_deny when a matching deny entitlement exists', async () => {
    const now = new Date('2026-03-10T10:00:00.000Z')
    vi.useFakeTimers()
    vi.setSystemTime(now)

    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'tenant-1',
        status: 'approved',
        modifiedAt: now,
      }),
    )
    queries.getTenantEntitlementsByService.mockReturnValue(() =>
      Promise.resolve([
        {
          id: 'ent-1',
          tenantId: 'tenant-1',
          serviceName: 'harbour',
          productCode: 'harbour_core',
          action: null,
          effect: 'allow',
          status: 'active',
          startsAt: null,
          expiresAt: null,
          metadata: null,
          createdAt: now,
          modifiedAt: now,
        },
        {
          id: 'ent-2',
          tenantId: 'tenant-1',
          serviceName: 'harbour',
          productCode: 'harbour_core',
          action: 'report.delete',
          effect: 'deny',
          status: 'active',
          startsAt: null,
          expiresAt: null,
          metadata: null,
          createdAt: now,
          modifiedAt: now,
        },
      ]),
    )

    const result = await checkAuthorization(buildCtx(queries as unknown as Partial<DatabaseQueries>))('harbour', {
      tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
      service: 'harbour',
      productCode: 'harbour_core',
      action: 'report.delete',
    })

    expect(result.allow).toBe(false)
    expect(result.reason).toBe('explicit_deny')
    expect(result.cacheTtlSeconds).toBe(15)

    vi.useRealTimers()
  })

  it('returns allowed_by_product when an active matching allow exists', async () => {
    const now = new Date('2026-03-10T10:00:00.000Z')
    vi.useFakeTimers()
    vi.setSystemTime(now)

    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'tenant-1',
        status: 'approved',
        modifiedAt: now,
      }),
    )
    queries.getTenantEntitlementsByService.mockReturnValue(() =>
      Promise.resolve([
        {
          id: 'ent-1',
          tenantId: 'tenant-1',
          serviceName: 'harbour',
          productCode: 'harbour_core',
          action: null,
          effect: 'allow',
          status: 'active',
          startsAt: null,
          expiresAt: null,
          metadata: null,
          createdAt: now,
          modifiedAt: now,
        },
      ]),
    )

    const result = await checkAuthorization(buildCtx(queries as unknown as Partial<DatabaseQueries>))('harbour', {
      tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
      service: 'harbour',
      productCode: 'harbour_core',
    })

    expect(result.allow).toBe(true)
    expect(result.reason).toBe('allowed_by_product')
    expect(result.cacheTtlSeconds).toBe(60)

    vi.useRealTimers()
  })

  it('ignores inactive or expired entitlements', async () => {
    const now = new Date('2026-03-10T10:00:00.000Z')
    vi.useFakeTimers()
    vi.setSystemTime(now)

    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'tenant-1',
        status: 'approved',
        modifiedAt: now,
      }),
    )
    queries.getTenantEntitlementsByService.mockReturnValue(() =>
      Promise.resolve([
        {
          id: 'ent-1',
          tenantId: 'tenant-1',
          serviceName: 'harbour',
          productCode: 'harbour_core',
          action: null,
          effect: 'allow',
          status: 'inactive',
          startsAt: null,
          expiresAt: null,
          metadata: null,
          createdAt: now,
          modifiedAt: now,
        },
        {
          id: 'ent-2',
          tenantId: 'tenant-1',
          serviceName: 'harbour',
          productCode: 'harbour_core',
          action: null,
          effect: 'allow',
          status: 'active',
          startsAt: null,
          expiresAt: new Date('2026-03-09T10:00:00.000Z'),
          metadata: null,
          createdAt: now,
          modifiedAt: now,
        },
      ]),
    )

    const result = await checkAuthorization(buildCtx(queries as unknown as Partial<DatabaseQueries>))('harbour', {
      tenantId: '3257c8b5-6f6f-4ff2-96ae-99f06a891eb3',
      service: 'harbour',
      productCode: 'harbour_core',
    })

    expect(result.allow).toBe(false)
    expect(result.reason).toBe('missing_entitlement')

    vi.useRealTimers()
  })
})

describe('authz management helpers', () => {
  it('creates a service key and returns the raw api key once', async () => {
    const queries = createQueries()
    queries.insertServiceApiKey.mockReturnValue(() => Promise.resolve({
      id: 'key-1',
      serviceName: 'wallet',
      environment: 'development',
      keyPrefix: 'msk_development_wallet_1234abcd',
      secretHash: 'hidden',
      status: 'active',
      expiresAt: null,
      lastUsedAt: null,
      createdAt: new Date(),
      rotatedAt: null,
      metadata: null,
    }))

    const result = await createServiceApiKey(buildCtx(queries as unknown as Partial<DatabaseQueries>))({
      serviceName: 'wallet',
      environment: 'development',
      expiresAt: null,
      metadata: null,
    })

    expect(result.apiKey).toContain('msk_development_wallet_')
    expect(result.serviceApiKey.secretHash).toBeUndefined()
    expect(queries.insertServiceApiKey).toHaveBeenCalled()
  })

  it('rotates a service key by marking the old one rotating and creating a new active key', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-11T15:00:00.000Z'))

    const queries = createQueries()
    queries.getServiceApiKeyById.mockReturnValue(() => Promise.resolve({
      id: 'old-key',
      serviceName: 'harbour',
      environment: 'production',
      keyPrefix: 'old',
      secretHash: 'hidden',
      status: 'active',
      expiresAt: null,
      lastUsedAt: null,
      createdAt: new Date(),
      rotatedAt: null,
      metadata: { note: 'current' },
    }))
    queries.updateServiceApiKeyById.mockImplementation(() => vi.fn().mockResolvedValue({
      id: 'old-key',
      status: 'rotating',
    }))
    queries.insertServiceApiKey.mockReturnValue(() => Promise.resolve({
      id: 'new-key',
      serviceName: 'harbour',
      environment: 'production',
      keyPrefix: 'new',
      secretHash: 'hidden',
      status: 'active',
      expiresAt: null,
      lastUsedAt: null,
      createdAt: new Date(),
      rotatedAt: null,
      metadata: { note: 'current' },
    }))

    const result = await rotateServiceApiKey(buildCtx(queries as unknown as Partial<DatabaseQueries>))('old-key', {
      expiresAt: null,
      metadata: null,
    })

    expect(result?.apiKey).toContain('msk_production_harbour_')
    expect(queries.updateServiceApiKeyById).toHaveBeenCalled()
    expect(queries.insertServiceApiKey).toHaveBeenCalled()
    const updateCall = queries.updateServiceApiKeyById.mock.results[0]?.value as ReturnType<typeof vi.fn>
    expect(updateCall).toHaveBeenCalledWith(
      'old-key',
      expect.objectContaining({
        status: 'rotating',
        metadata: expect.objectContaining({
          note: 'current',
          rotationGraceExpiresAt: '2026-03-11T15:05:00.000Z',
        }),
      }),
    )

    vi.useRealTimers()
  })

  it('allows overriding the rotating key grace period during rotation', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-11T15:00:00.000Z'))

    const queries = createQueries()
    queries.getServiceApiKeyById.mockReturnValue(() => Promise.resolve({
      id: 'old-key',
      serviceName: 'wallet',
      environment: 'development',
      keyPrefix: 'old',
      secretHash: 'hidden',
      status: 'active',
      expiresAt: null,
      lastUsedAt: null,
      createdAt: new Date(),
      rotatedAt: null,
      metadata: null,
    }))
    queries.updateServiceApiKeyById.mockImplementation(() => vi.fn().mockResolvedValue({
      id: 'old-key',
      status: 'rotating',
    }))
    queries.insertServiceApiKey.mockReturnValue(() => Promise.resolve({
      id: 'new-key',
      serviceName: 'wallet',
      environment: 'development',
      keyPrefix: 'new',
      secretHash: 'hidden',
      status: 'active',
      expiresAt: null,
      lastUsedAt: null,
      createdAt: new Date(),
      rotatedAt: null,
      metadata: null,
    }))

    await rotateServiceApiKey(buildCtx(queries as unknown as Partial<DatabaseQueries>))('old-key', {
      expiresAt: null,
      metadata: null,
      gracePeriodSeconds: 120,
    })

    const updateCall = queries.updateServiceApiKeyById.mock.results[0]?.value as ReturnType<typeof vi.fn>
    expect(updateCall).toHaveBeenCalledWith(
      'old-key',
      expect.objectContaining({
        metadata: expect.objectContaining({
          rotationGraceExpiresAt: '2026-03-11T15:02:00.000Z',
        }),
      }),
    )

    vi.useRealTimers()
  })

  it('refuses to rotate a revoked service key', async () => {
    const logger = createLogger()
    const queries = createQueries()
    queries.getServiceApiKeyById.mockReturnValue(() => Promise.resolve({
      id: 'revoked-key',
      serviceName: 'wallet',
      environment: 'production',
      keyPrefix: 'revoked',
      secretHash: 'hidden',
      status: 'revoked',
      expiresAt: null,
      lastUsedAt: null,
      createdAt: new Date(),
      rotatedAt: null,
      metadata: null,
    }))

    const result = await rotateServiceApiKey(buildCtx(queries as unknown as Partial<DatabaseQueries>, logger))('revoked-key', {
      expiresAt: null,
      metadata: null,
    })

    expect(result).toBeNull()
    expect(logger.warn).toHaveBeenCalled()
  })

  it('reuses tenant existence checks when creating entitlements', async () => {
    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() => Promise.resolve({ id: 'tenant-1' }))
    queries.insertTenantEntitlement.mockReturnValue(() => Promise.resolve({
      id: 'ent-1',
      tenantId: 'tenant-1',
      serviceName: 'gatehouse',
      productCode: 'gatehouse_core',
      action: null,
      effect: 'allow',
      status: 'active',
      startsAt: null,
      expiresAt: null,
      metadata: null,
      createdAt: new Date(),
      modifiedAt: new Date(),
    }))

    const result = await createTenantEntitlement(buildCtx(queries as unknown as Partial<DatabaseQueries>))('tenant-1', {
      serviceName: 'gatehouse',
      productCode: 'gatehouse_core',
      effect: 'allow',
      status: 'active',
      action: null,
      startsAt: null,
      expiresAt: null,
      metadata: null,
    })

    expect(result?.productCode).toBe('gatehouse_core')
    expect(queries.insertTenantEntitlement).toHaveBeenCalled()
  })

  it('updates and deletes only entitlements that belong to the requested tenant', async () => {
    const queries = createQueries()
    const existing = {
      id: 'ent-1',
      tenantId: 'tenant-1',
      serviceName: 'wallet',
      productCode: 'wallet_core',
      action: null,
      effect: 'allow',
      status: 'active',
      startsAt: null,
      expiresAt: null,
      metadata: null,
      createdAt: new Date(),
      modifiedAt: new Date(),
    }
    queries.getTenantEntitlementById.mockReturnValue(() => Promise.resolve(existing))
    queries.updateTenantEntitlementById.mockReturnValue(() => Promise.resolve({
      ...existing,
      effect: 'deny',
      action: 'wallet.disable',
    }))
    queries.deleteTenantEntitlementById.mockReturnValue(() => Promise.resolve(existing))

    const updated = await updateTenantEntitlement(buildCtx(queries as unknown as Partial<DatabaseQueries>))('tenant-1', 'ent-1', {
      effect: 'deny',
      action: 'wallet.disable',
    })
    const deleted = await deleteTenantEntitlement(buildCtx(queries as unknown as Partial<DatabaseQueries>))('tenant-1', 'ent-1')

    expect(updated?.effect).toBe('deny')
    expect(updated?.action).toBe('wallet.disable')
    expect(deleted?.id).toBe('ent-1')
  })

  it('returns null when revoking a non-existent service key', async () => {
    const logger = createLogger()
    const queries = createQueries()
    queries.getServiceApiKeyById.mockReturnValue(() => Promise.resolve(undefined))

    const result = await revokeServiceApiKey(buildCtx(queries as unknown as Partial<DatabaseQueries>, logger))('missing-key')

    expect(result).toBeNull()
    expect(logger.warn).toHaveBeenCalled()
  })
})
