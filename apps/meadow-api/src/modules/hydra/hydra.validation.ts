import { z } from 'zod'

export const initiateLoginSchema = z.object({
  login_challenge: z.string().min(1, 'Login challenge is required'),
})

export const completeLoginSchema = z.object({
  login_challenge: z.string().min(1, 'Login challenge is required'),
  ethereumAddress: z.string().regex(/^0x[0-9a-fA-F]{40}$/, 'Invalid Ethereum address'),
})

export const consentSchema = z.object({
  consent_challenge: z.string().min(1, 'Consent challenge is required'),
})

export type InitiateLoginInput = z.infer<typeof initiateLoginSchema>
export type CompleteLoginInput = z.infer<typeof completeLoginSchema>
export type ConsentInput = z.infer<typeof consentSchema>
