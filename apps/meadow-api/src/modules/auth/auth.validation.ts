import { z } from 'zod'

export const createSigninRequestSchema = z.object({
  ethereumAddress: z.string().regex(/^0x[0-9a-fA-F]{40}$/, 'Invalid Ethereum address'),
})

export const completeSigninSchema = z.object({
  signature: z.string().min(1, 'Signature is required'),
  ethereumAddress: z.string().regex(/^0x[0-9a-fA-F]{40}$/, 'Invalid Ethereum address'),
})

export type CreateSigninRequestInput = z.infer<typeof createSigninRequestSchema>
export type CompleteSigninInput = z.infer<typeof completeSigninSchema> & {
  id: string
  ip: string | null
  userAgent: string | null
}
