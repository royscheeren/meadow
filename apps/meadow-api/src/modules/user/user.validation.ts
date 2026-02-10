import { z } from 'zod'

export const updateUserStatusSchema = z.object({
  status: z.enum(['approved', 'rejected']),
})

export const updateUserProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
})

export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>
