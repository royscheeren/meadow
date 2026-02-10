export type SigninRequestStatus = 'pending' | 'completed' | 'expired'

export type SigninRequest = {
  id: string
  ethereumAddress: string
  nonce: string
  message: string
  status: SigninRequestStatus
  expiresAt: Date
  createdAt: Date
}

export type Session = {
  id: string
  userId: string
  ipAddress: string | null
  userAgent: string | null
  expiresAt: Date
  createdAt: Date
}
