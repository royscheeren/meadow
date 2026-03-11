import { randomUUID } from 'node:crypto'

import { and, eq, inArray } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createDatabaseConnection } from '../common/database/database'
import { applications, environments, sessions, tenants, users } from '../common/database/schema'

type Fixture = {
  tenantAId: string
  tenantBId: string
  sessionId: string
  environmentAId: string
  environmentBId: string
  userAId: string
  userBId: string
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

const seedFixture = async (): Promise<Fixture> => {
  const tenantAId = randomId()
  const tenantBId = randomId()
  const appAId = randomId()
  const appBId = randomId()
  const environmentAId = randomId()
  const environmentBId = randomId()
  const userAId = randomId()
  const userBId = randomId()
  const sessionId = randomId()

  await db.insert(tenants).values([
    { id: tenantAId, name: 'Tenant A', status: 'approved', type: 'tenant' },
    { id: tenantBId, name: 'Tenant B', status: 'approved', type: 'tenant' },
  ])

  await db.insert(applications).values([
    { id: appAId, tenantId: tenantAId, name: 'A App' },
    { id: appBId, tenantId: tenantBId, name: 'B App' },
  ])

  await db.insert(environments).values([
    {
      id: environmentAId,
      applicationId: appAId,
      tenantId: tenantAId,
      type: 'development',
      hydraClientId: `hydra-${randomId()}`,
    },
    {
      id: environmentBId,
      applicationId: appBId,
      tenantId: tenantBId,
      type: 'development',
      hydraClientId: `hydra-${randomId()}`,
    },
  ])

  await db.insert(users).values([
    { id: userAId, tenantId: tenantAId, environmentId: environmentAId, status: 'active' },
    { id: userBId, tenantId: tenantBId, environmentId: environmentBId, status: 'active' },
  ])

  await db.insert(sessions).values({
    id: sessionId,
    tenantId: tenantAId,
    expiresAt: futureDate(),
    ipAddress: '127.0.0.1',
    userAgent: 'vitest',
  })

  return { tenantAId, tenantBId, sessionId, environmentAId, environmentBId, userAId, userBId }
}

const cleanupFixture = async (data?: Fixture) => {
  if (!data) return

  await db.delete(tenants).where(inArray(tenants.id, [data.tenantAId, data.tenantBId]))
}

describe('RLS e2e', () => {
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

  it('returns no users when querying another tenant environment', async () => {
    const response = await app.request(`/users?environmentId=${fixture.environmentBId}`, {
      headers: { cookie: `meadow_session=${fixture.sessionId}` },
    })

    expect(response.status).toBe(200)
    const body = (await response.json()) as { data: Array<{ id: string }> }
    expect(body.data).toEqual([])
  })

  it('returns only current tenant users for own environment', async () => {
    const response = await app.request(`/users?environmentId=${fixture.environmentAId}`, {
      headers: { cookie: `meadow_session=${fixture.sessionId}` },
    })

    expect(response.status).toBe(200)
    const body = (await response.json()) as { data: Array<{ id: string }> }
    expect(body.data.map((user) => user.id)).toEqual([fixture.userAId])
  })

  it('cannot update another tenant user status through scoped route', async () => {
    const response = await app.request(`/users/${fixture.userBId}/status?environmentId=${fixture.environmentBId}`, {
      method: 'PATCH',
      headers: {
        cookie: `meadow_session=${fixture.sessionId}`,
        origin: browserOrigin,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ status: 'blocked' }),
    })

    expect(response.status).toBe(404)

    const [persisted] = await db
      .select({ status: users.status })
      .from(users)
      .where(and(eq(users.id, fixture.userBId), eq(users.tenantId, fixture.tenantBId)))

    expect(persisted?.status).toBe('active')
  })
})
