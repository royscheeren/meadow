import { z } from 'zod'

export const updateEndUserStatusSchema = z.object({
  status: z.enum(['active', 'blocked']),
})

export type UpdateEndUserStatusInput = z.infer<typeof updateEndUserStatusSchema>
