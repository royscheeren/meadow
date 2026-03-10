import type { DatabaseConnection } from '../database/database'
import type { DatabaseQueries } from '../database/queries/queries.types'
import type { HydraAdmin } from '../hydra/client'
import type { PinoLogger } from '../logging/logger'
import type { InternalServiceName } from '../types/service'

export type Env = {
  Variables: {
    db: { db: DatabaseConnection; queries: DatabaseQueries }
    logger: PinoLogger
    tenantId?: string
    serviceKeyId?: string
    serviceName?: InternalServiceName
    hydra: HydraAdmin
  }
}
