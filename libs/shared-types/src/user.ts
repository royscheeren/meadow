export type UserStatus = 'pending' | 'approved' | 'rejected'
export type UserType = 'god' | 'user'

export type User = {
  id: string
  ethereumAddress: string
  publicKey: string
  name: string
  status: UserStatus
  type: UserType
  metadata: Record<string, unknown> | null
  createdAt: Date
  modifiedAt: Date
}
