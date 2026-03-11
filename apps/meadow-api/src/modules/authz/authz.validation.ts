import { z } from 'zod'

const serviceNameSchema = z.enum(['harbour', 'gatehouse', 'wallet'])
const nullableDateSchema = z.coerce.date().nullable().optional()
const metadataSchema = z.record(z.string(), z.unknown()).nullable().optional()
const gracePeriodSecondsSchema = z.coerce.number().int().min(0).max(3600).optional()

export const authzCheckSchema = z.object({
  tenantId: z.string().uuid(),
  service: serviceNameSchema,
  productCode: z.string().min(1).max(100),
  action: z.string().min(1).max(100).optional(),
  resource: z.string().min(1).max(255).nullable().optional(),
  context: z.record(z.string(), z.unknown()).optional(),
})

export const createServiceApiKeySchema = z.object({
  serviceName: serviceNameSchema,
  environment: z.string().min(1).max(100),
  expiresAt: nullableDateSchema,
  metadata: metadataSchema,
})

export const rotateServiceApiKeySchema = z.object({
  expiresAt: nullableDateSchema,
  metadata: metadataSchema,
  gracePeriodSeconds: gracePeriodSecondsSchema,
})

export const createTenantEntitlementSchema = z.object({
  serviceName: serviceNameSchema,
  productCode: z.string().min(1).max(100),
  action: z.string().min(1).max(100).nullable().optional(),
  effect: z.enum(['allow', 'deny']).default('allow'),
  status: z.enum(['active', 'inactive']).default('active'),
  startsAt: nullableDateSchema,
  expiresAt: nullableDateSchema,
  metadata: metadataSchema,
})

export const updateTenantEntitlementSchema = createTenantEntitlementSchema.partial()

export type AuthzCheckInput = z.infer<typeof authzCheckSchema>
export type CreateServiceApiKeyInput = z.infer<typeof createServiceApiKeySchema>
export type RotateServiceApiKeyInput = z.infer<typeof rotateServiceApiKeySchema>
export type CreateTenantEntitlementInput = z.infer<typeof createTenantEntitlementSchema>
export type UpdateTenantEntitlementInput = z.infer<typeof updateTenantEntitlementSchema>
