export type InternalServiceName = 'harbour' | 'gatehouse' | 'wallet'

export type AuthzDecision = {
  allow: boolean
  reason: string
  entitlements: string[]
  cacheTtlSeconds: number
  staleTtlSeconds: number
  policyVersion: string
}
