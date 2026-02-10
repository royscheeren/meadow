import { Link, Outlet, createFileRoute, useRouterState } from '@tanstack/react-router'

import { requireAuth } from '../../common/guards/auth.guard.js'
import { useSession } from '../../common/context/SessionContext.js'

export const Route = createFileRoute('/dashboard/_layout')({
  beforeLoad: requireAuth,
  component: DashboardLayout,
})

const navLinks = [
  { to: '/dashboard', label: 'Home', exact: true },
  { to: '/dashboard/clients', label: 'OIDC Clients' },
  { to: '/dashboard/account', label: 'Account' },
]

function DashboardLayout() {
  const { session, disconnect } = useSession()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <span className="text-xl font-semibold text-gray-900">Meadow</span>
        <div className="flex items-center gap-4">
          {session?.role === 'god' && (
            <Link to="/admin" className="text-sm text-indigo-600 hover:underline">
              Admin
            </Link>
          )}
          <span className="text-sm text-gray-500 font-mono">
            {session?.address.slice(0, 6)}…{session?.address.slice(-4)}
          </span>
          <button onClick={disconnect} className="text-sm text-gray-500 hover:text-gray-700">
            Disconnect
          </button>
        </div>
      </header>

      <div className="flex">
        <nav className="w-56 min-h-[calc(100vh-57px)] bg-white border-r border-gray-200 px-3 py-6 space-y-1">
          {navLinks.map(({ to, label, exact }) => {
            const active = exact ? pathname === to : pathname.startsWith(to)
            return (
              <Link
                key={to}
                to={to}
                className={`block px-3 py-2 rounded-md text-sm font-medium ${active ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
