import { describe, expect, it } from 'vitest'

import type { TenantEntitlement } from '@meadow/shared-types'
import {
  emptyEntitlementForm,
  emptyServiceKeyForm,
  entitlementToFormState,
  formatDate,
  formatDateTimeLocal,
  toIsoOrNull,
  toServiceApiKeyPayload,
  toTenantEntitlementPayload,
} from './access.js'

describe('access helpers', () => {
  it('provides stable empty form defaults', () => {
    expect(emptyServiceKeyForm).toEqual({
      serviceName: 'harbour',
      environment: 'development',
      expiresAt: '',
    })

    expect(emptyEntitlementForm).toEqual({
      serviceName: 'harbour',
      productCode: '',
      action: '',
      effect: 'allow',
      status: 'active',
      expiresAt: '',
    })
  })

  it('converts empty datetime input to null and preserves valid values as ISO strings', () => {
    expect(toIsoOrNull('')).toBeNull()
    expect(toIsoOrNull('   ')).toBeNull()
    expect(toIsoOrNull('2026-03-10T12:34')).toBe(new Date('2026-03-10T12:34').toISOString())
  })

  it('normalizes the service key payload', () => {
    expect(
      toServiceApiKeyPayload({
        serviceName: 'wallet',
        environment: '  production  ',
        expiresAt: '2026-03-10T12:34',
      }),
    ).toEqual({
      serviceName: 'wallet',
      environment: 'production',
      expiresAt: new Date('2026-03-10T12:34').toISOString(),
    })
  })

  it('normalizes entitlement payload fields', () => {
    expect(
      toTenantEntitlementPayload({
        serviceName: 'gatehouse',
        productCode: '  gatehouse_core  ',
        action: '   ',
        effect: 'deny',
        status: 'inactive',
        expiresAt: '',
      }),
    ).toEqual({
      serviceName: 'gatehouse',
      productCode: 'gatehouse_core',
      action: null,
      effect: 'deny',
      status: 'inactive',
      expiresAt: null,
    })
  })

  it('maps entitlements back into editable form state', () => {
    const entitlement: TenantEntitlement = {
      id: 'ent-1',
      tenantId: 'tenant-1',
      serviceName: 'harbour',
      productCode: 'harbour_core',
      action: 'report.delete',
      effect: 'deny',
      status: 'active',
      startsAt: null,
      expiresAt: new Date('2026-03-10T12:34:00.000Z'),
      metadata: null,
      createdAt: new Date('2026-03-10T10:00:00.000Z'),
      modifiedAt: new Date('2026-03-10T10:00:00.000Z'),
    }

    expect(entitlementToFormState(entitlement)).toEqual({
      serviceName: 'harbour',
      productCode: 'harbour_core',
      action: 'report.delete',
      effect: 'deny',
      status: 'active',
      expiresAt: formatDateTimeLocal(entitlement.expiresAt),
    })
  })

  it('handles empty and non-empty display formatting', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate(undefined)).toBe('—')
    expect(formatDate('2026-03-10T12:34:00.000Z')).not.toBe('—')
  })
})
