import { sql } from 'drizzle-orm'
import { NodePgDatabase, drizzle } from 'drizzle-orm/node-postgres'

import * as schema from './schema.js'

export type DatabaseConnection = NodePgDatabase<typeof schema>

export const createDatabaseConnection = (connectionString: string): DatabaseConnection =>
  drizzle({ connection: { connectionString }, schema })

export const withTenantRls = async <T>(
  db: DatabaseConnection,
  tenantId: string,
  run: (tx: DatabaseConnection) => Promise<T>,
): Promise<T> =>
  db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.tenant_id', ${tenantId}, true)`)

    return run(tx as DatabaseConnection)
  })
