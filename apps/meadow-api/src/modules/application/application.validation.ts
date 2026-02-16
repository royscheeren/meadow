import { z } from 'zod'

export const createApplicationSchema = z.object({
  name: z.string().min(1).max(100),
  redirectUris: z.array(z.string().url()).min(1),
  postLogoutRedirectUris: z.array(z.string().url()).default([]),
  grantTypes: z
    .array(z.enum(['authorization_code', 'refresh_token', 'client_credentials', 'implicit']))
    .default(['authorization_code', 'refresh_token']),
  responseTypes: z
    .array(z.enum(['code', 'id_token', 'token']))
    .default(['code']),
  scope: z.string().default('openid profile email offline_access'),
  tokenEndpointAuthMethod: z.enum(['client_secret_basic', 'client_secret_post', 'none']).default('client_secret_basic'),
  clientUri: z.string().url().optional().or(z.literal('')),
  logoUri: z.string().url().optional().or(z.literal('')),
  allowedCorsOrigins: z.array(z.string().url()).default([]),
})

export const updateApplicationSchema = z.object({
  name: z.string().min(1).max(100),
})

export const createEnvironmentSchema = z.object({
  type: z.enum(['development', 'production']),
})

export const updateEnvironmentSchema = z.object({
  redirect_uris: z.array(z.string().url()).min(1).optional(),
  post_logout_redirect_uris: z.array(z.string().url()).optional(),
  grant_types: z.array(z.enum(['authorization_code', 'refresh_token', 'client_credentials', 'implicit'])).optional(),
  response_types: z.array(z.enum(['code', 'id_token', 'token'])).optional(),
  scope: z.string().optional(),
  token_endpoint_auth_method: z.enum(['client_secret_basic', 'client_secret_post', 'none']).optional(),
  client_uri: z.string().url().nullable().optional(),
  logo_uri: z.string().url().nullable().optional(),
  allowed_cors_origins: z.array(z.string().url()).optional(),
})

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>
export type CreateEnvironmentInput = z.infer<typeof createEnvironmentSchema>
export type UpdateEnvironmentInput = z.infer<typeof updateEnvironmentSchema>
