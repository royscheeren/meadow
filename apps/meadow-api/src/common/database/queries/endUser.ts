import { and, eq, isNotNull } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { users, globalIdentifiers } from '../schema.js'

export type NewEndUser = typeof users.$inferInsert
export type EndUserRow = typeof users.$inferSelect
type IdentityInput = {
  method: string
  namespace: string | null
  chainId: string | null
  scopedIdentifier: string
}

export const getOrCreateEnvironmentUser =
  (db: DatabaseConnection) =>
  async (tenantId: string, environmentId: string, identity: IdentityInput) => {
    const existing = await db.query.globalIdentifiers.findFirst({
      where: and(
        eq(globalIdentifiers.tenantId, tenantId),
        eq(globalIdentifiers.method, identity.method),
        eq(globalIdentifiers.scopedIdentifier, identity.scopedIdentifier),
        isNotNull(globalIdentifiers.userId),
      ),
      with: { user: { with: { globalIdentifiers: true } } },
    })

    // Check if the existing user belongs to this environment
    if (existing?.user && existing.user.environmentId === environmentId) return existing.user

    // Create new user scoped to this environment
    const [user] = await db.insert(users).values({ tenantId, environmentId }).returning()

    await db.insert(globalIdentifiers).values({
      userId: user.id,
      tenantId,
      method: identity.method,
      namespace: identity.namespace,
      chainId: identity.chainId,
      scopedIdentifier: identity.scopedIdentifier,
    })

    return db.query.users.findFirst({
      where: eq(users.id, user.id),
      with: { globalIdentifiers: true },
    })
  }

export const getAllEnvironmentUsers = (db: DatabaseConnection) => async (environmentId: string) =>
  db.query.users.findMany({
    where: eq(users.environmentId, environmentId),
    orderBy: (u, { desc }) => [desc(u.createdAt)],
    with: { globalIdentifiers: true },
  })

export const getEnvironmentUserById = (db: DatabaseConnection) => async (environmentId: string, userId: string) =>
  db.query.users.findFirst({
    where: and(eq(users.id, userId), eq(users.environmentId, environmentId)),
    with: { globalIdentifiers: true },
  })

export const updateEnvironmentUser =
  (db: DatabaseConnection) =>
  async (environmentId: string, userId: string, data: Partial<Pick<NewEndUser, 'status' | 'metadata'>>) => {
    const [updated] = await db
      .update(users)
      .set({ ...data, modifiedAt: new Date() })
      .where(and(eq(users.id, userId), eq(users.environmentId, environmentId)))
      .returning()
    return updated ?? null
  }
