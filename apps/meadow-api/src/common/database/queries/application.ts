import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { applications } from '../schema.js'

export type NewApplication = typeof applications.$inferInsert
export type ApplicationRow = typeof applications.$inferSelect

export const insertApplication = (db: DatabaseConnection) => async (data: NewApplication) =>
  db.insert(applications).values(data).returning().then(rows => rows[0])

export const getApplicationsByUserId = (db: DatabaseConnection) => async (userId: string) =>
  db.query.applications.findMany({
    where: eq(applications.userId, userId),
    orderBy: (c, { desc }) => [desc(c.createdAt)],
  })

export const getApplicationByHydraId = (db: DatabaseConnection) => async (hydraClientId: string) =>
  db.query.applications.findFirst({ where: eq(applications.hydraClientId, hydraClientId) })

export const deleteApplication = (db: DatabaseConnection) => async (hydraClientId: string) =>
  db.delete(applications).where(eq(applications.hydraClientId, hydraClientId)).returning()
