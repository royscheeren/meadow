import { NodePgDatabase, drizzle } from 'drizzle-orm/node-postgres'

import * as schema from './schema.js'

export type DatabaseConnection = NodePgDatabase<typeof schema>

export const createDatabaseConnection = (connectionString: string): DatabaseConnection =>
  drizzle({ connection: { connectionString }, schema })
