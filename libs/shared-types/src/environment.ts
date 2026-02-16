export type EnvironmentType = 'development' | 'production'

export type Environment = {
  id: string
  applicationId: string
  tenantId: string
  type: EnvironmentType
  hydraClientId: string
  redirect_uris: string[]
  post_logout_redirect_uris: string[]
  grant_types: string[]
  response_types: string[]
  scope: string
  token_endpoint_auth_method: string
  client_uri: string | null
  logo_uri: string | null
  allowed_cors_origins: string[]
  client_secret: string | null
  createdAt: Date
  modifiedAt: Date
}
