import type { PgTransaction } from 'drizzle-orm/pg-core'
import type { PinoLogger } from '../logging/logger.js'
import type { DatabaseConnection } from '../database/database.js'
import type { DatabaseQueries } from '../database/queries/queries.types.js'
import type { HydraAdmin } from '../hydra/client.js'

export type Env = {
  Variables: {
    db: { db: DatabaseConnection; queries: DatabaseQueries }
    logger: PinoLogger
    tenantId?: string
    hydra: HydraAdmin
    rlsDb?: PgTransaction<any, any, any>
  }
}
