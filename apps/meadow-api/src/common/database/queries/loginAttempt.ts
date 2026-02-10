import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { loginAttempts } from '../schema.js'

export type NewLoginAttempt = typeof loginAttempts.$inferInsert
export type LoginAttemptRow = typeof loginAttempts.$inferSelect

export const insertLoginAttempt = (db: DatabaseConnection) => async (data: NewLoginAttempt) =>
  db.insert(loginAttempts).values(data).returning().then(rows => rows[0])

export const getLoginAttemptByChallenge = (db: DatabaseConnection) => async (hydraChallenge: string) =>
  db.query.loginAttempts.findFirst({ where: eq(loginAttempts.hydraChallenge, hydraChallenge) })

export const updateLoginAttempt =
  (db: DatabaseConnection) => async (id: string, data: Partial<NewLoginAttempt>) =>
    db.update(loginAttempts).set(data).where(eq(loginAttempts.id, id)).returning().then(rows => rows[0])
