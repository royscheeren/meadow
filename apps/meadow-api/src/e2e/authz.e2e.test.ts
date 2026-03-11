import { randomUUID } from 'node:crypto'

import { eq, inArray } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createServiceApiKeyValue } from '../common/crypto/serviceApiKey'
import { createDatabaseConnection } from '../common/database/database'
import { serviceApiKeys, sessions, tenantEntitlements, tenants } from '../common/database/schema'

type Fixture = {
  adminTenantId: string
  approvedTenantId: string
  pendingTenantId: string
  adminSessionId: string
  harbourApiKey: string
  gatehouseApiKey: string
  revokedWalletApiKey: string
  insertedServiceKeyIds: string[]
}

type AppModule = typeof import('../app')

const randomId = () => randomUUID()
const futureDate = () => new Date(Date.now() + 60 * 60 * 1000)
const browserOrigin = 'http://localhost:3000'

let app: AppModule['app']
const db = createDatabaseConnection(process.env.DATABASE_URL!)
let fixture: Fixture

const closeDb = async () => {
  const client = (db as unknown as { $client?: { end?: () => Promise<void> } }).$client
  await client?.end?.()
}

const insertServiceKey = async (
  serviceName: 'harbour' | 'gatehouse' | 'wallet',
  environment = `test-${randomId()}`,
  status: 'active' | 'rotating' | 'revoked' = 'active',
) => {
  const generated = createServiceApiKeyValue(serviceName, environment)
  const [serviceKey] = await db
    .insert(serviceApiKeys)
    .values({
      serviceName,
      environment,
      keyPrefix: generated.keyPrefix,
      secretHash: generated.secretHash,
      status,
    })
    .returning()

  return {
    id: serviceKey.id,
    apiKey: generated.rawKey,
  }
}

const seedFixture = async (): Promise<Fixture> => {
  const adminTenantId = randomId()
  const approvedTenantId = randomId()
  const pendingTenantId = randomId()
  const adminSessionId = randomId()

  await db.insert(tenants).values([
    { id: adminTenantId, name: 'Admin', status: 'approved', type: 'admin' },
    { id: approvedTenantId, name: 'Approved Tenant', status: 'approved', type: 'tenant' },
    { id: pendingTenantId, name: 'Pending Tenant', status: 'pending', type: 'tenant' },
  ])

  await db.insert(sessions).values({
    id: adminSessionId,
    tenantId: adminTenantId,
    expiresAt: futureDate(),
    ipAddress: '127.0.0.1',
    userAgent: 'vitest',
  })

  const harbourKey = await insertServiceKey('harbour')
  const gatehouseKey = await insertServiceKey('gatehouse')
  const walletKey = await insertServiceKey('wallet', `test-${randomId()}`, 'revoked')

  return {
    adminTenantId,
    approvedTenantId,
    pendingTenantId,
    adminSessionId,
    harbourApiKey: harbourKey.apiKey,
    gatehouseApiKey: gatehouseKey.apiKey,
    revokedWalletApiKey: walletKey.apiKey,
    insertedServiceKeyIds: [harbourKey.id, gatehouseKey.id, walletKey.id],
  }
}

const cleanupFixture = async (data?: Fixture) => {
  if (!data) return

  if (data.insertedServiceKeyIds.length > 0) {
    await db.delete(serviceApiKeys).where(inArray(serviceApiKeys.id, data.insertedServiceKeyIds))
  }

  await db.delete(tenants).where(inArray(tenants.id, [data.adminTenantId, data.approvedTenantId, data.pendingTenantId]))
}

describe('Authz e2e', () => {
  beforeAll(async () => {
    const imported = await import('../app')
    app = imported.app
  })

  beforeEach(async () => {
    fixture = await seedFixture()
  })

  afterEach(async () => {
    await cleanupFixture(fixture)
  })

  afterAll(async () => {
    await cleanupFixture(fixture)
    await closeDb()
  })

  it('allows an authorized service request when a matching active entitlement exists', async () => {
    await db.insert(tenantEntitlements).values({
      tenantId: fixture.approvedTenantId,
      serviceName: 'harbour',
      productCode: 'harbour_core',
      effect: 'allow',
      status: 'active',
    })

    const response = await app.request('/authz/check', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${fixture.harbourApiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        tenantId: fixture.approvedTenantId,
        service: 'harbour',
        productCode: 'harbour_core',
      }),
    })

    expect(response.status).toBe(200)
    const body = (await response.json()) as { data: { allow: boolean; reason: string; cacheTtlSeconds: number } }
    expect(body.data.allow).toBe(true)
    expect(body.data.reason).toBe('allowed_by_product')
    expect(body.data.cacheTtlSeconds).toBe(60)
  })

  it('denies a request when the authenticated service asks for another service', async () => {
    const response = await app.request('/authz/check', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${fixture.harbourApiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        tenantId: fixture.approvedTenantId,
        service: 'gatehouse',
        productCode: 'gatehouse_core',
      }),
    })

    expect(response.status).toBe(200)
    const body = (await response.json()) as { data: { allow: boolean; reason: string } }
    expect(body.data.allow).toBe(false)
    expect(body.data.reason).toBe('service_mismatch')
  })

  it('rejects revoked service keys before evaluating authz', async () => {
    const response = await app.request('/authz/check', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${fixture.revokedWalletApiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        tenantId: fixture.approvedTenantId,
        service: 'wallet',
        productCode: 'wallet_core',
      }),
    })

    expect(response.status).toBe(401)
    const body = (await response.json()) as { error: string }
    expect(body.error).toBe('Service API key is revoked')
  })

  it('prefers an explicit deny entitlement over a broader allow', async () => {
    await db.insert(tenantEntitlements).values([
      {
        tenantId: fixture.approvedTenantId,
        serviceName: 'harbour',
        productCode: 'harbour_core',
        action: null,
        effect: 'allow',
        status: 'active',
      },
      {
        tenantId: fixture.approvedTenantId,
        serviceName: 'harbour',
        productCode: 'harbour_core',
        action: 'report.delete',
        effect: 'deny',
        status: 'active',
      },
    ])

    const response = await app.request('/authz/check', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${fixture.harbourApiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        tenantId: fixture.approvedTenantId,
        service: 'harbour',
        productCode: 'harbour_core',
        action: 'report.delete',
      }),
    })

    expect(response.status).toBe(200)
    const body = (await response.json()) as { data: { allow: boolean; reason: string } }
    expect(body.data.allow).toBe(false)
    expect(body.data.reason).toBe('explicit_deny')
  })

  it('lets admins create, rotate, and revoke service keys', async () => {
    const createResponse = await app.request('/admin/service-keys', {
      method: 'POST',
      headers: {
        cookie: `meadow_session=${fixture.adminSessionId}`,
        origin: browserOrigin,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        serviceName: 'wallet',
        environment: 'development',
      }),
    })

    expect(createResponse.status).toBe(201)
    const created = (await createResponse.json()) as { data: { apiKey: string; serviceApiKey: { id: string; serviceName: string; status: string } } }
    expect(created.data.apiKey).toContain('msk_development_wallet_')
    expect(created.data.serviceApiKey.serviceName).toBe('wallet')
    expect(created.data.serviceApiKey.status).toBe('active')

    fixture.insertedServiceKeyIds.push(created.data.serviceApiKey.id)

    const rotateResponse = await app.request(`/admin/service-keys/${created.data.serviceApiKey.id}/rotate`, {
      method: 'POST',
      headers: {
        cookie: `meadow_session=${fixture.adminSessionId}`,
        origin: browserOrigin,
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
    })

    expect(rotateResponse.status).toBe(200)
    const rotated = (await rotateResponse.json()) as { data: { apiKey: string; serviceApiKey: { id: string; status: string } } }
    expect(rotated.data.apiKey).toContain('msk_development_wallet_')
    expect(rotated.data.serviceApiKey.status).toBe('active')
    fixture.insertedServiceKeyIds.push(rotated.data.serviceApiKey.id)

    const previous = await db.query.serviceApiKeys.findFirst({
      where: eq(serviceApiKeys.id, created.data.serviceApiKey.id),
    })
    expect(previous?.status).toBe('rotating')

    const revokeResponse = await app.request(`/admin/service-keys/${rotated.data.serviceApiKey.id}/revoke`, {
      method: 'POST',
      headers: {
        cookie: `meadow_session=${fixture.adminSessionId}`,
        origin: browserOrigin,
      },
    })

    expect(revokeResponse.status).toBe(200)
    const revoked = (await revokeResponse.json()) as { data: { status: string } }
    expect(revoked.data.status).toBe('revoked')
  })

  it('lets admins create, update, list, and delete tenant entitlements', async () => {
    const createResponse = await app.request(`/admin/tenants/${fixture.approvedTenantId}/entitlements`, {
      method: 'POST',
      headers: {
        cookie: `meadow_session=${fixture.adminSessionId}`,
        origin: browserOrigin,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        serviceName: 'gatehouse',
        productCode: 'gatehouse_core',
        effect: 'allow',
        status: 'active',
      }),
    })

    expect(createResponse.status).toBe(201)
    const created = (await createResponse.json()) as { data: { id: string; productCode: string; serviceName: string } }
    expect(created.data.productCode).toBe('gatehouse_core')
    expect(created.data.serviceName).toBe('gatehouse')

    const listResponse = await app.request(`/admin/tenants/${fixture.approvedTenantId}/entitlements`, {
      headers: {
        cookie: `meadow_session=${fixture.adminSessionId}`,
      },
    })

    expect(listResponse.status).toBe(200)
    const listed = (await listResponse.json()) as { data: Array<{ id: string }> }
    expect(listed.data.map(entry => entry.id)).toContain(created.data.id)

    const updateResponse = await app.request(`/admin/tenants/${fixture.approvedTenantId}/entitlements/${created.data.id}`, {
      method: 'PATCH',
      headers: {
        cookie: `meadow_session=${fixture.adminSessionId}`,
        origin: browserOrigin,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        action: 'tenant.approve',
        effect: 'deny',
      }),
    })

    expect(updateResponse.status).toBe(200)
    const updated = (await updateResponse.json()) as { data: { action: string; effect: string } }
    expect(updated.data.action).toBe('tenant.approve')
    expect(updated.data.effect).toBe('deny')

    const deleteResponse = await app.request(`/admin/tenants/${fixture.approvedTenantId}/entitlements/${created.data.id}`, {
      method: 'DELETE',
      headers: {
        cookie: `meadow_session=${fixture.adminSessionId}`,
        origin: browserOrigin,
      },
    })

    expect(deleteResponse.status).toBe(200)

    const deleted = await db.query.tenantEntitlements.findFirst({
      where: eq(tenantEntitlements.id, created.data.id),
    })
    expect(deleted).toBeUndefined()
  })
})
