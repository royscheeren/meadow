import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { applications } from '../schema.js'

export type NewApplication = typeof applications.$inferInsert
export type ApplicationRow = typeof applications.$inferSelect

export const insertApplication = (db: DatabaseConnection) => async (data: NewApplication) =>
  db.insert(applications).values(data).returning().then(rows => rows[0])

export const getApplicationsByTenantId = (db: DatabaseConnection) => async (tenantId: string) =>
  db.query.applications.findMany({
    where: eq(applications.tenantId, tenantId),
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    with: { environments: true },
  })

export const getApplicationById = (db: DatabaseConnection) => async (id: string) =>
  db.query.applications.findFirst({
    where: eq(applications.id, id),
    with: { environments: true },
  })

export const deleteApplication = (db: DatabaseConnection) => async (id: string) =>
  db.delete(applications).where(eq(applications.id, id)).returning()

export const updateApplicationName =
  (db: DatabaseConnection) =>
  async (id: string, name: string) =>
    db
      .update(applications)
      .set({ name, modifiedAt: new Date() })
      .where(eq(applications.id, id))
      .returning()
      .then(rows => rows[0] ?? null)
