import { createDatabaseConnection } from './database.js'
import * as schema from './schema.js'

const seed = async () => {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required')

  const godAddress = process.env.GOD_ETHEREUM_ADDRESS
  if (!godAddress) throw new Error('GOD_ETHEREUM_ADDRESS is required')

  const db = createDatabaseConnection(connectionString)

  const address = godAddress.toLowerCase()

  // Check if an admin tenant with this address already exists
  const existing = await db.query.globalIdentifiers.findFirst({
    where: (gi, { eq }) => eq(gi.scopedIdentifier, address),
    with: { tenant: true },
  })

  if (existing) {
    console.log(`Admin tenant already exists for: ${godAddress}`)
    process.exit(0)
  }

  // Create the admin tenant
  const [tenant] = await db
    .insert(schema.tenants)
    .values({
      name: 'Admin',
      status: 'approved',
      type: 'admin',
    })
    .returning()

  // Create the global identifier linking the ethereum address to the tenant
  await db.insert(schema.globalIdentifiers).values({
    tenantId: tenant.id,
    method: 'ethereum',
    namespace: 'eip155',
    chainId: '1',
    scopedIdentifier: address,
  })

  console.log(`Admin tenant seeded: ${godAddress}`)
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
