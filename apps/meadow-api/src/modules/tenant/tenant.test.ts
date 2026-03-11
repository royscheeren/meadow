import { describe, expect, it, vi } from 'vitest'

import type { DatabaseQueries } from '../../common/database/queries/queries.types'
import { transitionTenant, updateAdminTenantProfile } from './tenant'

const createLogger = () =>
  ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }) as const

const createQueries = () =>
  ({
    getTenantById: vi.fn(),
    updateTenantById: vi.fn(),
    deleteSessionsByTenantId: vi.fn(),
  }) as unknown as {
    getTenantById: ReturnType<typeof vi.fn>
    updateTenantById: ReturnType<typeof vi.fn>
    deleteSessionsByTenantId: ReturnType<typeof vi.fn>
  }

const createDb = () =>
  ({
    transaction: vi.fn(async (run: (tx: unknown) => Promise<unknown>) => run({})),
  }) as const

const buildCtx = (db: ReturnType<typeof createDb>, queries: Partial<DatabaseQueries>, logger = createLogger()) => ({
  db: db as unknown as never,
  queries: queries as DatabaseQueries,
  logger,
})

describe('tenant management helpers', () => {
  it('rejects profile updates for protected admin tenants', async () => {
    const db = createDb()
    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'admin-tenant',
        type: 'admin',
        metadata: null,
      }),
    )

    const result = await updateAdminTenantProfile(buildCtx(db, queries as unknown as Partial<DatabaseQueries>))(
      'admin-tenant',
      {
        name: 'Should Not Save',
        metadata: { email: 'admin@example.com' },
      },
    )

    expect(result).toEqual({ ok: false, code: 'protected_admin' })
    expect(queries.updateTenantById).not.toHaveBeenCalled()
  })

  it('transitions a tenant and revokes sessions for suspended tenants', async () => {
    const db = createDb()
    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'tenant-1',
        type: 'tenant',
        status: 'approved',
      }),
    )
    queries.updateTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'tenant-1',
        status: 'suspended',
      }),
    )
    queries.deleteSessionsByTenantId.mockReturnValue(() => Promise.resolve([]))

    const result = await transitionTenant(buildCtx(db, queries as unknown as Partial<DatabaseQueries>))('tenant-1', {
      action: 'suspend',
    })

    expect(result).toEqual({ ok: true, data: { id: 'tenant-1', status: 'suspended' } })
    expect(db.transaction).toHaveBeenCalledOnce()
    expect(queries.updateTenantById).toHaveBeenCalledOnce()
    expect(queries.deleteSessionsByTenantId).toHaveBeenCalledOnce()
  })

  it('rejects invalid lifecycle transitions', async () => {
    const db = createDb()
    const queries = createQueries()
    queries.getTenantById.mockReturnValue(() =>
      Promise.resolve({
        id: 'tenant-1',
        type: 'tenant',
        status: 'pending',
      }),
    )

    const result = await transitionTenant(buildCtx(db, queries as unknown as Partial<DatabaseQueries>))('tenant-1', {
      action: 'archive',
    })

    expect(result).toEqual({ ok: false, code: 'invalid_transition' })
    expect(db.transaction).not.toHaveBeenCalled()
    expect(queries.updateTenantById).not.toHaveBeenCalled()
    expect(queries.deleteSessionsByTenantId).not.toHaveBeenCalled()
  })
})
