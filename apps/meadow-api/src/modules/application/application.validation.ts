import { z } from 'zod'

export const createApplicationSchema = z.object({
  name: z.string().min(1).max(100),
  redirectUris: z.array(z.string().url()).min(1),
  grantTypes: z.array(z.string()).default(['authorization_code', 'refresh_token']),
  responseTypes: z.array(z.string()).default(['code']),
  scope: z.string().default('openid profile email offline_access'),
  tokenEndpointAuthMethod: z.enum(['client_secret_basic', 'client_secret_post', 'none']).default('client_secret_basic'),
})

export const updateApplicationSchema = createApplicationSchema.partial()

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>
