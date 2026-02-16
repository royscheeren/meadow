import { and, eq } from 'drizzle-orm'

import { DatabaseConnection } from '../database.js'
import { environments } from '../schema.js'

export type NewEnvironment = typeof environments.$inferInsert
export type EnvironmentRow = typeof environments.$inferSelect

export const insertEnvironment = (db: DatabaseConnection) => async (data: NewEnvironment) =>
  db.insert(environments).values(data).returning().then(rows => rows[0])

export const getEnvironmentsByApplicationId = (db: DatabaseConnection) => async (applicationId: string) =>
  db.query.environments.findMany({
    where: eq(environments.applicationId, applicationId),
    orderBy: (e, { asc }) => [asc(e.type)],
  })

export const getEnvironmentById = (db: DatabaseConnection) => async (id: string) =>
  db.query.environments.findFirst({ where: eq(environments.id, id) })

export const getEnvironmentByHydraClientId = (db: DatabaseConnection) => async (hydraClientId: string) =>
  db.query.environments.findFirst({ where: eq(environments.hydraClientId, hydraClientId) })

export const getEnvironmentByAppAndType =
  (db: DatabaseConnection) =>
  async (applicationId: string, type: 'development' | 'production') =>
    db.query.environments.findFirst({
      where: and(eq(environments.applicationId, applicationId), eq(environments.type, type)),
    })

export const deleteEnvironment = (db: DatabaseConnection) => async (id: string) =>
  db.delete(environments).where(eq(environments.id, id)).returning()
