import { describe, expect, it } from 'vitest'

import { camelize } from './camelize'

describe('camelize', () => {
  it('camelizes nested object keys recursively', () => {
    expect(
      camelize({
        tenant_id: 'tenant-1',
        service_config: {
          redirect_uris: ['https://example.com/callback'],
        },
        entitlement_list: [{ product_code: 'wallet_core' }],
      }),
    ).toEqual({
      tenantId: 'tenant-1',
      serviceConfig: {
        redirectUris: ['https://example.com/callback'],
      },
      entitlementList: [{ productCode: 'wallet_core' }],
    })
  })

  it('leaves non-plain objects untouched', () => {
    const value = new Date('2026-03-10T00:00:00.000Z')

    expect(camelize({ created_at: value })).toEqual({
      createdAt: value,
    })
  })
})
