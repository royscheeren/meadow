export type Application = {
  id: string
  userId: string
  hydraClientId: string
  name: string
  redirectUris: string[]
  grantTypes: string[]
  responseTypes: string[]
  scope: string
  tokenEndpointAuthMethod: string
  createdAt: Date
  modifiedAt: Date
}
