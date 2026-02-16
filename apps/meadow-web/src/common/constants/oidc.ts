export const GRANT_TYPE_OPTIONS = [
  { value: 'authorization_code', label: 'Authorization Code' },
  { value: 'refresh_token', label: 'Refresh Token' },
  { value: 'client_credentials', label: 'Client Credentials' },
  { value: 'implicit', label: 'Implicit' },
] as const

export const RESPONSE_TYPE_OPTIONS = [
  { value: 'code', label: 'Code' },
  { value: 'id_token', label: 'ID Token' },
  { value: 'token', label: 'Token' },
] as const
