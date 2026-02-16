import { z } from 'zod'
import { buildProfileUpdateSchema, tenantProfileFields } from '@meadow/shared-types'

export const updateTenantStatusSchema = z.object({
  status: z.enum(['approved', 'rejected']),
})

export const updateTenantProfileSchema = buildProfileUpdateSchema(tenantProfileFields)

export type UpdateTenantStatusInput = z.infer<typeof updateTenantStatusSchema>
export type UpdateTenantProfileInput = z.infer<typeof updateTenantProfileSchema>
