import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { oidcClients } from '../schema.js'

export type NewOidcClient = typeof oidcClients.$inferInsert
export type OidcClientRow = typeof oidcClients.$inferSelect

export const insertOidcClient = (db: DatabaseConnection) => async (data: NewOidcClient) =>
  db.insert(oidcClients).values(data).returning().then(rows => rows[0])

export const getOidcClientsByUserId = (db: DatabaseConnection) => async (userId: string) =>
  db.query.oidcClients.findMany({
    where: eq(oidcClients.userId, userId),
    orderBy: (c, { desc }) => [desc(c.createdAt)],
  })

export const getOidcClientByHydraId = (db: DatabaseConnection) => async (hydraClientId: string) =>
  db.query.oidcClients.findFirst({ where: eq(oidcClients.hydraClientId, hydraClientId) })

export const deleteOidcClient = (db: DatabaseConnection) => async (hydraClientId: string) =>
  db.delete(oidcClients).where(eq(oidcClients.hydraClientId, hydraClientId)).returning()
