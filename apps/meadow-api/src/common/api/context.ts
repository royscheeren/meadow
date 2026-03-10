import type { DatabaseConnection } from '../database/database.js'
import type { DatabaseQueries } from '../database/queries/queries.types.js'
import type { HydraAdmin } from '../hydra/client.js'
import type { PinoLogger } from '../logging/logger.js'

export type Env = {
  Variables: {
    db: { db: DatabaseConnection; queries: DatabaseQueries }
    logger: PinoLogger
    tenantId?: string
    hydra: HydraAdmin
  }
}
