import { eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { serviceApiKeys } from '../schema.js'

export type NewServiceApiKey = typeof serviceApiKeys.$inferInsert
export type ServiceApiKeyRow = typeof serviceApiKeys.$inferSelect

export const getServiceApiKeyByPrefix = (db: DatabaseConnection) => async (keyPrefix: string) =>
  db.query.serviceApiKeys.findFirst({
    where: eq(serviceApiKeys.keyPrefix, keyPrefix),
  })

export const getServiceApiKeyById = (db: DatabaseConnection) => async (id: string) =>
  db.query.serviceApiKeys.findFirst({
    where: eq(serviceApiKeys.id, id),
  })

export const insertServiceApiKey = (db: DatabaseConnection) => async (data: NewServiceApiKey) =>
  db.insert(serviceApiKeys).values(data).returning().then(rows => rows[0])

export const updateServiceApiKeyById = (db: DatabaseConnection) => async (id: string, data: Partial<NewServiceApiKey>) =>
  db
    .update(serviceApiKeys)
    .set(data)
    .where(eq(serviceApiKeys.id, id))
    .returning()
    .then(rows => rows[0] ?? null)

export const getServiceApiKeys = (db: DatabaseConnection) => async () =>
  db.query.serviceApiKeys.findMany({
    orderBy: (table, { desc }) => [desc(table.createdAt)],
  })
