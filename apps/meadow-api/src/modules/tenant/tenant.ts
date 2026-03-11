import type { TenantStatus } from '@meadow/shared-types'
import { DatabaseConnection } from '../../common/database/database'
import { DatabaseQueries } from '../../common/database/queries/queries.types'
import { PinoLogger } from '../../common/logging/logger'
import type {
  TenantTransitionInput,
  UpdateAdminTenantProfileInput,
  UpdateTenantProfileInput,
  UpdateTenantStatusInput,
} from './tenant.validation'

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
}

type TenantMutationFailureCode = 'not_found' | 'protected_admin' | 'invalid_transition'
type TenantMutationResult<T> = { ok: true; data: T } | { ok: false; code: TenantMutationFailureCode }

const terminalTenantStatuses: TenantStatus[] = ['rejected', 'archived']
const revokedSessionStatuses: TenantStatus[] = ['rejected', 'suspended', 'archived']

const allowedTransitions: Record<TenantStatus, TenantStatus[]> = {
  pending: ['approved', 'rejected'],
  approved: ['suspended', 'archived'],
  rejected: [],
  suspended: ['approved', 'archived'],
  archived: [],
}

const transitionActionToStatus: Record<TenantTransitionInput['action'], TenantStatus> = {
  approve: 'approved',
  reject: 'rejected',
  suspend: 'suspended',
  archive: 'archived',
}

const isProtectedAdminTenant = (tenant: { type: string }) => tenant.type === 'admin'

const updateTenantProfileRecord = async (
  db: DatabaseConnection,
  queries: DatabaseQueries,
  logger: PinoLogger,
  id: string,
  input: UpdateTenantProfileInput | UpdateAdminTenantProfileInput,
) => {
  const { metadata: newMetadata, ...columnFields } = input

  if (newMetadata && Object.keys(newMetadata).length > 0) {
    const existing = await queries.getTenantById(db)(id)
    if (!existing) {
      logger.warn({ id }, 'Tenant not found for profile update')
      return null
    }

    const mergedMetadata = {
      ...((existing.metadata as Record<string, unknown>) ?? {}),
      ...newMetadata,
    }

    const updated = await queries.updateTenantById(db)(id, {
      ...columnFields,
      metadata: mergedMetadata,
    })
    return updated ?? null
  }

  const updated = await queries.updateTenantById(db)(id, columnFields)
  if (!updated) {
    logger.warn({ id }, 'Tenant not found for profile update')
    return null
  }
  return updated
}

export const getTenantById =
  ({ db, queries }: ServiceContext) =>
  async (id: string) =>
    queries.getTenantById(db)(id)

export const getAdminTenantById =
  ({ db, queries }: ServiceContext) =>
  async (id: string) =>
    queries.getTenantById(db)(id)

export const getAllTenants =
  ({ db, queries }: ServiceContext) =>
  async () =>
    queries.getAllTenants(db)()

export const updateTenantStatus =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: UpdateTenantStatusInput) => {
    const updated = await queries.updateTenantById(db)(id, { status: input.status })
    if (!updated) {
      logger.warn({ id }, 'Tenant not found for status update')
      return null
    }
    return updated
  }

export const updateTenantProfile =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: UpdateTenantProfileInput) =>
    updateTenantProfileRecord(db, queries, logger, id, input)

export const updateAdminTenantProfile =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: UpdateAdminTenantProfileInput) => {
    const existing = await queries.getTenantById(db)(id)
    if (!existing) {
      logger.warn({ id }, 'Tenant not found for admin profile update')
      return { ok: false, code: 'not_found' } as const
    }

    if (isProtectedAdminTenant(existing)) {
      logger.warn({ id }, 'Attempted to mutate protected admin tenant')
      return { ok: false, code: 'protected_admin' } as const
    }

    const updated = await updateTenantProfileRecord(db, queries, logger, id, input)
    if (!updated) {
      return { ok: false, code: 'not_found' } as const
    }

    return { ok: true, data: updated } as const
  }

export const transitionTenant =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: TenantTransitionInput) => {
    const existing = await queries.getTenantById(db)(id)
    if (!existing) {
      logger.warn({ id, action: input.action }, 'Tenant not found for lifecycle transition')
      return { ok: false, code: 'not_found' } as const
    }

    if (isProtectedAdminTenant(existing)) {
      logger.warn({ id, action: input.action }, 'Attempted to transition protected admin tenant')
      return { ok: false, code: 'protected_admin' } as const
    }

    if (terminalTenantStatuses.includes(existing.status as TenantStatus)) {
      logger.warn({ id, status: existing.status, action: input.action }, 'Tenant is in a terminal status')
      return { ok: false, code: 'invalid_transition' } as const
    }

    const nextStatus = transitionActionToStatus[input.action]
    const currentStatus = existing.status as TenantStatus
    const isAllowed = allowedTransitions[currentStatus].includes(nextStatus)

    if (!isAllowed) {
      logger.warn({ id, currentStatus, nextStatus }, 'Invalid tenant lifecycle transition')
      return { ok: false, code: 'invalid_transition' } as const
    }

    const updated = await db.transaction(async (tx) => {
      const transactionalDb = tx as DatabaseConnection

      const updated = await queries.updateTenantById(transactionalDb)(id, { status: nextStatus })

      if (!updated) {
        logger.warn({ id, nextStatus }, 'Tenant disappeared during lifecycle transition')
        return null
      }

      if (revokedSessionStatuses.includes(nextStatus)) {
        await queries.deleteSessionsByTenantId(transactionalDb)(id)
      }

      return updated
    })

    if (!updated) {
      return { ok: false, code: 'not_found' } as const
    }

    return { ok: true, data: updated } as const
  }
