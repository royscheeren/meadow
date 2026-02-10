import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { useSession } from '../common/context/SessionContext.js'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

function LandingPage() {
  const { session, sessionLoading, connect } = useSession()
  const navigate = useNavigate()

  if (!sessionLoading && session) {
    navigate({ to: '/dashboard' })
    return null
  }

  const handleConnect = async () => {
    try {
      await connect()
      navigate({ to: '/dashboard' })
    } catch (err) {
      console.error('Connect failed:', err)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full text-center space-y-8 p-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Meadow</h1>
          <p className="mt-3 text-lg text-gray-500">Open-source OIDC provider powered by Ethereum</p>
        </div>

        {sessionLoading ? (
          <p className="text-gray-400">Loading…</p>
        ) : (
          <button
            onClick={handleConnect}
            className="w-full py-3 px-6 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Connect Wallet
          </button>
        )}
      </div>
    </div>
  )
}
