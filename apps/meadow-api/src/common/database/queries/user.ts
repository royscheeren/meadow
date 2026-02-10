import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { users } from '../schema.js'

export type NewUser = typeof users.$inferInsert
export type UserRow = typeof users.$inferSelect

export const getUserById = (db: DatabaseConnection) => async (id: string) =>
  db.query.users.findFirst({ where: eq(users.id, id) })

export const getUserByEthereumAddress = (db: DatabaseConnection) => async (ethereumAddress: string) =>
  db.query.users.findFirst({ where: eq(users.ethereumAddress, ethereumAddress.toLowerCase()) })

export const insertUser = (db: DatabaseConnection) => async (data: NewUser) =>
  db.insert(users).values(data).returning().then(rows => rows[0])

export const updateUserById = (db: DatabaseConnection) => async (id: string, data: Partial<NewUser>) =>
  db
    .update(users)
    .set({ ...data, modifiedAt: new Date() })
    .where(eq(users.id, id))
    .returning()
    .then(rows => rows[0])

export const getAllUsers = (db: DatabaseConnection) => async () =>
  db.query.users.findMany({ orderBy: (u, { desc }) => [desc(u.createdAt)] })
