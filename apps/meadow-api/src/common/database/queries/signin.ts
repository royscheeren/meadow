import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { signinRequests } from '../schema.js'

export type NewSigninRequest = typeof signinRequests.$inferInsert
export type SigninRequestRow = typeof signinRequests.$inferSelect

export const insertSigninRequest = (db: DatabaseConnection) => async (data: NewSigninRequest) =>
  db.insert(signinRequests).values(data).returning().then(rows => rows[0])

export const getSigninRequestById = (db: DatabaseConnection) => async (id: string) =>
  db.query.signinRequests.findFirst({ where: eq(signinRequests.id, id) })

export const updateSigninRequest =
  (db: DatabaseConnection) => async (id: string, data: Partial<NewSigninRequest>) =>
    db.update(signinRequests).set(data).where(eq(signinRequests.id, id)).returning().then(rows => rows[0])
