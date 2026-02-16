import { eq, lt } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { sessions } from '../schema.js'

export type NewSession = typeof sessions.$inferInsert
export type SessionRow = typeof sessions.$inferSelect

export const createSession = (db: DatabaseConnection) => async (data: NewSession) =>
  db.insert(sessions).values(data).returning().then(rows => rows[0])

export const getSessionById = (db: DatabaseConnection) => async (id: string) =>
  db.query.sessions.findFirst({ where: eq(sessions.id, id) })

export const deleteSession = (db: DatabaseConnection) => async (id: string) =>
  db.delete(sessions).where(eq(sessions.id, id)).returning()

export const deleteSessionsByTenantId = (db: DatabaseConnection) => async (tenantId: string) =>
  db.delete(sessions).where(eq(sessions.tenantId, tenantId)).returning()

export const cleanExpiredSessions = (db: DatabaseConnection) => async () =>
  db.delete(sessions).where(lt(sessions.expiresAt, new Date())).returning()
