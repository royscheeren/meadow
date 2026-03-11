import { buildProfileUpdateSchema, tenantProfileFields } from '@meadow/shared-types'
import { z } from 'zod'

export const updateTenantStatusSchema = z.object({
  status: z.enum(['approved', 'rejected']),
})

export const updateTenantProfileSchema = buildProfileUpdateSchema(tenantProfileFields)
export const updateAdminTenantProfileSchema = buildProfileUpdateSchema(tenantProfileFields)
export const tenantTransitionSchema = z.object({
  action: z.enum(['approve', 'reject', 'suspend', 'archive']),
})

export type UpdateTenantStatusInput = z.infer<typeof updateTenantStatusSchema>
export type UpdateTenantProfileInput = z.infer<typeof updateTenantProfileSchema>
export type UpdateAdminTenantProfileInput = z.infer<typeof updateAdminTenantProfileSchema>
export type TenantTransitionInput = z.infer<typeof tenantTransitionSchema>
