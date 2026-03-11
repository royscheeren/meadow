import { DatabaseConnection } from '../../common/database/database'
import type { ServiceApiKeyRow } from '../../common/database/queries/serviceApiKey'
import { DatabaseQueries } from '../../common/database/queries/queries.types'
import type { TenantEntitlementRow } from '../../common/database/queries/tenantEntitlement'
import { createServiceApiKeyValue } from '../../common/crypto/serviceApiKey'
import { PinoLogger } from '../../common/logging/logger'
import type { AuthzDecision, InternalServiceName } from '../../common/types/service'
import type {
  AuthzCheckInput,
  CreateServiceApiKeyInput,
  CreateTenantEntitlementInput,
  RotateServiceApiKeyInput,
  UpdateTenantEntitlementInput,
} from './authz.validation'

type ServiceContext = {
  db: DatabaseConnection
  queries: DatabaseQueries
  logger: PinoLogger
}

export const DEFAULT_ROTATING_KEY_GRACE_PERIOD_SECONDS = 300

const POSITIVE_CACHE_TTL_SECONDS = 60
const NEGATIVE_CACHE_TTL_SECONDS = 15
const STALE_CACHE_TTL_SECONDS = 300

type ServiceApiKeyMetadata = Record<string, unknown> | null

const getRotationGraceExpiresAt = (metadata: ServiceApiKeyMetadata): Date | null => {
  const raw = metadata && typeof metadata === 'object' ? metadata.rotationGraceExpiresAt : null
  if (typeof raw !== 'string') return null

  const parsed = new Date(raw)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

const buildRotatingMetadata = (
  metadata: ServiceApiKeyMetadata,
  gracePeriodSeconds: number,
  now: Date,
): Record<string, unknown> => ({
  ...(metadata ?? {}),
  rotationGraceExpiresAt: new Date(now.getTime() + gracePeriodSeconds * 1000).toISOString(),
})

const sanitizeServiceApiKey = ({ secretHash: _secretHash, ...serviceApiKey }: ServiceApiKeyRow) => serviceApiKey

const isEntitlementActive = (entitlement: TenantEntitlementRow, now: Date) => {
  if (entitlement.status !== 'active') return false
  if (entitlement.startsAt && entitlement.startsAt > now) return false
  if (entitlement.expiresAt && entitlement.expiresAt <= now) return false
  return true
}

const matchesRequest = (entitlement: TenantEntitlementRow, productCode: string, action?: string) => {
  if (entitlement.productCode !== productCode) return false
  if (!action) return entitlement.action === null
  return entitlement.action === null || entitlement.action === action
}

const buildDecision = (allow: boolean, reason: string, entitlements: string[], policyVersion: string): AuthzDecision => ({
  allow,
  reason,
  entitlements,
  cacheTtlSeconds: allow ? POSITIVE_CACHE_TTL_SECONDS : NEGATIVE_CACHE_TTL_SECONDS,
  staleTtlSeconds: STALE_CACHE_TTL_SECONDS,
  policyVersion,
})

export const checkAuthorization =
  ({ db, queries, logger }: ServiceContext) =>
    async (
    serviceName: InternalServiceName,
    input: AuthzCheckInput,
  ): Promise<AuthzDecision> => {
    if (serviceName !== input.service) {
      logger.warn({ authenticatedService: serviceName, requestedService: input.service }, 'Service attempted cross-service authz check')
      return buildDecision(false, 'service_mismatch', [], new Date().toISOString())
    }

    const tenant = await queries.getTenantById(db)(input.tenantId)
    if (!tenant || tenant.status !== 'approved') {
      return buildDecision(false, tenant ? 'tenant_not_approved' : 'tenant_not_found', [], new Date().toISOString())
    }

    const rows = await queries.getTenantEntitlementsByService(db)(input.tenantId, input.service)
    const now = new Date()
    const entitlements = rows.filter(row => isEntitlementActive(row, now))
    const matchedEntitlements = entitlements.filter(row => matchesRequest(row, input.productCode, input.action))
    const policyVersion =
      matchedEntitlements
        .map(row => row.modifiedAt.toISOString())
        .sort()
        .at(-1) ?? tenant.modifiedAt.toISOString()

    const denyMatch = matchedEntitlements.find(row => row.effect === 'deny')
    if (denyMatch) {
      return buildDecision(false, 'explicit_deny', [denyMatch.productCode], policyVersion)
    }

    const allowMatch = matchedEntitlements.find(row => row.effect === 'allow')
    if (allowMatch) {
      return buildDecision(true, allowMatch.action ? 'allowed_by_action' : 'allowed_by_product', [allowMatch.productCode], policyVersion)
    }

    return buildDecision(false, 'missing_entitlement', [], policyVersion)
  }

export const getServiceApiKeys =
  ({ db, queries }: ServiceContext) =>
  async () =>
    queries.getServiceApiKeys(db)().then(rows => rows.map(sanitizeServiceApiKey))

export const createServiceApiKey =
  ({ db, queries }: ServiceContext) =>
  async (input: CreateServiceApiKeyInput) => {
    const keyValue = createServiceApiKeyValue(input.serviceName, input.environment)
    const serviceApiKey = await queries.insertServiceApiKey(db)({
      serviceName: input.serviceName,
      environment: input.environment,
      keyPrefix: keyValue.keyPrefix,
      secretHash: keyValue.secretHash,
      status: 'active',
      expiresAt: input.expiresAt ?? null,
      metadata: input.metadata ?? null,
    })

    return {
      apiKey: keyValue.rawKey,
      serviceApiKey: sanitizeServiceApiKey(serviceApiKey),
    }
  }

export const rotateServiceApiKey =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string, input: RotateServiceApiKeyInput) => {
    const existing = await queries.getServiceApiKeyById(db)(id)
    if (!existing) {
      logger.warn({ id }, 'Service API key not found for rotation')
      return null
    }

    if (existing.status === 'revoked') {
      logger.warn({ id }, 'Refusing to rotate revoked service API key')
      return null
    }

    const nextKeyValue = createServiceApiKeyValue(existing.serviceName, existing.environment)
    const now = new Date()
    const gracePeriodSeconds = input.gracePeriodSeconds ?? DEFAULT_ROTATING_KEY_GRACE_PERIOD_SECONDS

    await queries.updateServiceApiKeyById(db)(id, {
      status: 'rotating',
      rotatedAt: now,
      metadata: buildRotatingMetadata(existing.metadata as ServiceApiKeyMetadata, gracePeriodSeconds, now),
    })

    const serviceApiKey = await queries.insertServiceApiKey(db)({
      serviceName: existing.serviceName,
      environment: existing.environment,
      keyPrefix: nextKeyValue.keyPrefix,
      secretHash: nextKeyValue.secretHash,
      status: 'active',
      expiresAt: input.expiresAt ?? existing.expiresAt ?? null,
      metadata: input.metadata ?? existing.metadata ?? null,
    })

    return {
      apiKey: nextKeyValue.rawKey,
      serviceApiKey: sanitizeServiceApiKey(serviceApiKey),
    }
  }

export const revokeServiceApiKey =
  ({ db, queries, logger }: ServiceContext) =>
  async (id: string) => {
    const existing = await queries.getServiceApiKeyById(db)(id)
    if (!existing) {
      logger.warn({ id }, 'Service API key not found for revoke')
      return null
    }

    return queries
      .updateServiceApiKeyById(db)(id, {
        status: 'revoked',
        rotatedAt: new Date(),
      })
      .then(updated => (updated ? sanitizeServiceApiKey(updated) : null))
  }

export const getTenantEntitlements =
  ({ db, queries }: ServiceContext) =>
  async (tenantId: string) =>
    queries.getTenantEntitlements(db)(tenantId)

export const createTenantEntitlement =
  ({ db, queries, logger }: ServiceContext) =>
  async (tenantId: string, input: CreateTenantEntitlementInput) => {
    const tenant = await queries.getTenantById(db)(tenantId)
    if (!tenant) {
      logger.warn({ tenantId }, 'Tenant not found for entitlement creation')
      return null
    }

    return queries.insertTenantEntitlement(db)({
      tenantId,
      serviceName: input.serviceName,
      productCode: input.productCode,
      action: input.action ?? null,
      effect: input.effect,
      status: input.status,
      startsAt: input.startsAt ?? null,
      expiresAt: input.expiresAt ?? null,
      metadata: input.metadata ?? null,
    })
  }

export const updateTenantEntitlement =
  ({ db, queries, logger }: ServiceContext) =>
  async (tenantId: string, entitlementId: string, input: UpdateTenantEntitlementInput) => {
    const existing = await queries.getTenantEntitlementById(db)(entitlementId)
    if (!existing || existing.tenantId !== tenantId) {
      logger.warn({ tenantId, entitlementId }, 'Tenant entitlement not found for update')
      return null
    }

    return queries.updateTenantEntitlementById(db)(entitlementId, {
      ...input,
      action: input.action === undefined ? existing.action : input.action,
      metadata: input.metadata === undefined ? existing.metadata : input.metadata,
      startsAt: input.startsAt === undefined ? existing.startsAt : input.startsAt,
      expiresAt: input.expiresAt === undefined ? existing.expiresAt : input.expiresAt,
    })
  }

export const deleteTenantEntitlement =
  ({ db, queries, logger }: ServiceContext) =>
  async (tenantId: string, entitlementId: string) => {
    const existing = await queries.getTenantEntitlementById(db)(entitlementId)
    if (!existing || existing.tenantId !== tenantId) {
      logger.warn({ tenantId, entitlementId }, 'Tenant entitlement not found for delete')
      return null
    }

    return queries.deleteTenantEntitlementById(db)(entitlementId)
  }
