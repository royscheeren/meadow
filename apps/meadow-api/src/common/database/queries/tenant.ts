import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { globalIdentifiers, tenants } from '../schema.js'

export type NewTenant = typeof tenants.$inferInsert
export type TenantRow = typeof tenants.$inferSelect

export const getTenantById = (db: DatabaseConnection) => async (id: string) =>
  db.query.tenants.findFirst({ where: eq(tenants.id, id), with: { globalIdentifiers: true } })

export const getTenantByScopedIdentifier = (db: DatabaseConnection) => async (scopedIdentifier: string) =>
  db.query.globalIdentifiers
    .findFirst({
      where: eq(globalIdentifiers.scopedIdentifier, scopedIdentifier.toLowerCase()),
      with: { tenant: true },
    })
    .then(result => result?.tenant)

export const insertTenant = (db: DatabaseConnection) => async (data: NewTenant) =>
  db.insert(tenants).values(data).returning().then(rows => rows[0])

export const updateTenantById = (db: DatabaseConnection) => async (id: string, data: Partial<NewTenant>) =>
  db
    .update(tenants)
    .set({ ...data, modifiedAt: new Date() })
    .where(eq(tenants.id, id))
    .returning()
    .then(rows => rows[0])

export const getAllTenants = (db: DatabaseConnection) => async () =>
  db.query.tenants.findMany({ orderBy: (t, { desc }) => [desc(t.createdAt)], with: { globalIdentifiers: true } })
