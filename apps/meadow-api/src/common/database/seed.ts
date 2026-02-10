import 'dotenv/config'

import { createDatabaseConnection } from './database.js'
import * as schema from './schema.js'

const seed = async () => {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required')

  const godAddress = process.env.GOD_ETHEREUM_ADDRESS
  if (!godAddress) throw new Error('GOD_ETHEREUM_ADDRESS is required')

  const db = createDatabaseConnection(connectionString)

  await db
    .insert(schema.users)
    .values({
      ethereumAddress: godAddress.toLowerCase(),
      name: 'God',
      status: 'approved',
      type: 'god',
    })
    .onConflictDoNothing({ target: schema.users.ethereumAddress })

  console.log(`God user seeded: ${godAddress}`)
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
