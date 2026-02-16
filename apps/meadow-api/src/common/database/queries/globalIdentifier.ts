import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { globalIdentifiers } from '../schema.js'

export type NewGlobalIdentifier = typeof globalIdentifiers.$inferInsert
export type GlobalIdentifierRow = typeof globalIdentifiers.$inferSelect

export const insertGlobalIdentifier = (db: DatabaseConnection) => async (data: NewGlobalIdentifier) =>
  db.insert(globalIdentifiers).values(data).onConflictDoNothing().returning().then(rows => rows[0])

export const getGlobalIdentifierByScopedIdentifier = (db: DatabaseConnection) => async (scopedIdentifier: string) =>
  db.query.globalIdentifiers.findFirst({ where: eq(globalIdentifiers.scopedIdentifier, scopedIdentifier.toLowerCase()) })

export const getGlobalIdentifiersByTenantId = (db: DatabaseConnection) => async (tenantId: string) =>
  db.query.globalIdentifiers.findMany({
    where: eq(globalIdentifiers.tenantId, tenantId),
    orderBy: (gi, { desc }) => [desc(gi.createdAt)],
  })
