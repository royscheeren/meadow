import { createServiceApiKeyValue } from '../crypto/serviceApiKey.js'
import { createDatabaseConnection } from './database.js'
import { serviceApiKeys } from './schema.js'

const SERVICE_NAMES = ['harbour', 'gatehouse', 'wallet'] as const

const seedServiceKeys = async () => {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required')

  const environment = process.env.SERVICE_KEY_ENVIRONMENT ?? process.env.ENV ?? 'development'
  const db = createDatabaseConnection(connectionString)

  for (const serviceName of SERVICE_NAMES) {
    const existing = await db.query.serviceApiKeys.findFirst({
      where: (table, { and, eq, inArray }) =>
        and(
          eq(table.serviceName, serviceName),
          eq(table.environment, environment),
          inArray(table.status, ['active', 'rotating']),
        ),
    })

    if (existing) {
      console.log(`Service key already exists for ${serviceName} (${environment}) with prefix ${existing.keyPrefix}`)
      continue
    }

    const generated = createServiceApiKeyValue(serviceName, environment)
    const [created] = await db
      .insert(serviceApiKeys)
      .values({
        serviceName,
        environment,
        keyPrefix: generated.keyPrefix,
        secretHash: generated.secretHash,
        status: 'active',
      })
      .returning()

    console.log(`${serviceName} (${environment}) created`)
    console.log(`  id: ${created.id}`)
    console.log(`  prefix: ${created.keyPrefix}`)
    console.log(`  apiKey: ${generated.rawKey}`)
  }
}

seedServiceKeys().catch(err => {
  console.error('Service key seed failed:', err)
  process.exit(1)
})
