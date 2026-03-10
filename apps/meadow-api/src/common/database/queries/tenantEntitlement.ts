import { and, eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { tenantEntitlements } from '../schema.js'

export type NewTenantEntitlement = typeof tenantEntitlements.$inferInsert
export type TenantEntitlementRow = typeof tenantEntitlements.$inferSelect

export const getTenantEntitlements = (db: DatabaseConnection) => async (tenantId: string) =>
  db.query.tenantEntitlements.findMany({
    where: eq(tenantEntitlements.tenantId, tenantId),
    orderBy: (table, { desc }) => [desc(table.createdAt)],
  })

export const getTenantEntitlementById = (db: DatabaseConnection) => async (id: string) =>
  db.query.tenantEntitlements.findFirst({
    where: eq(tenantEntitlements.id, id),
  })

export const getTenantEntitlementsByService = (db: DatabaseConnection) => async (tenantId: string, serviceName: 'harbour' | 'gatehouse' | 'wallet') =>
  db.query.tenantEntitlements.findMany({
    where: and(eq(tenantEntitlements.tenantId, tenantId), eq(tenantEntitlements.serviceName, serviceName)),
    orderBy: (table, { desc }) => [desc(table.createdAt)],
  })

export const insertTenantEntitlement = (db: DatabaseConnection) => async (data: NewTenantEntitlement) =>
  db.insert(tenantEntitlements).values(data).returning().then(rows => rows[0])

export const updateTenantEntitlementById =
  (db: DatabaseConnection) => async (id: string, data: Partial<NewTenantEntitlement>) =>
    db
      .update(tenantEntitlements)
      .set({ ...data, modifiedAt: new Date() })
      .where(eq(tenantEntitlements.id, id))
      .returning()
      .then(rows => rows[0] ?? null)

export const deleteTenantEntitlementById = (db: DatabaseConnection) => async (id: string) =>
  db.delete(tenantEntitlements).where(eq(tenantEntitlements.id, id)).returning().then(rows => rows[0] ?? null)
