import { migrate } from 'drizzle-orm/node-postgres/migrator'

import { createDatabaseConnection } from './database.js'

const runMigration = async () => {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required')

  const env = process.env.ENV
  if (!env) throw new Error('ENV is required')

  const db = createDatabaseConnection(connectionString)

  try {
    await migrate(db, { migrationsFolder: `./drizzle/migrations/${env}` })
    console.log(`Migrations complete (${env})`)
  } catch (error) {
    console.error('Migration failed:', error)
    process.exit(1)
  } finally {
    process.exit(0)
  }
}

runMigration()
