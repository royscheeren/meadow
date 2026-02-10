import { ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react'

import { createSigninRequest, completeSignin, fetchCurrentUser, logout } from '../api/auth/index.js'
import { connectWallet, disconnectWallet, signMessage } from '../web3/ethereum.js'

export type Session = {
  id: string
  address: string
  role: 'god' | 'user'
  name: string
  status: string
}

export type SessionContextValue = {
  session: Session | null
  sessionLoading: boolean
  connect: () => Promise<void>
  disconnect: () => Promise<void>
}

const SessionContext = createContext<SessionContextValue>({} as SessionContextValue)

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)

  // Hydrate session from existing cookie on mount
  useEffect(() => {
    fetchCurrentUser()
      .then(user => {
        if (user) {
          setSession({
            id: user.id,
            address: user.ethereumAddress,
            role: user.type,
            name: user.name,
            status: user.status,
          })
        }
      })
      .catch(() => {
        // 401 — no active session, stay logged out
      })
      .finally(() => setSessionLoading(false))
  }, [])

  const connect = useCallback(async () => {
    const { signer, address } = await connectWallet()

    const request = await createSigninRequest(address)
    if (!request) throw new Error('Failed to create signin request')

    const signature = await signMessage(signer)(request.message)

    await completeSignin(request.id, address, signature)

    const user = await fetchCurrentUser()
    if (!user) throw new Error('Failed to fetch user after signin')

    setSession({
      id: user.id,
      address: user.ethereumAddress,
      role: user.type,
      name: user.name,
      status: user.status,
    })
  }, [])

  const disconnect = useCallback(async () => {
    try {
      await logout()
    } catch {
      // ignore logout errors
    }
    disconnectWallet()
    setSession(null)
  }, [])

  return (
    <SessionContext.Provider value={{ session, sessionLoading, connect, disconnect }}>
      {children}
    </SessionContext.Provider>
  )
}

export const useSession = (): SessionContextValue => {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within SessionProvider')
  return ctx
}
