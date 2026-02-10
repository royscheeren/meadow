import { Link, Outlet, createFileRoute, useRouterState } from '@tanstack/react-router'

import { requireAdmin } from '../../common/guards/admin.guard.js'
import { useSession } from '../../common/context/SessionContext.js'

export const Route = createFileRoute('/admin/_layout')({
  beforeLoad: requireAdmin,
  component: AdminLayout,
})

const navLinks = [
  { to: '/admin', label: 'Overview', exact: true },
  { to: '/admin/users', label: 'Users' },
]

function AdminLayout() {
  const { session, disconnect } = useSession()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-indigo-700 px-6 py-4 flex items-center justify-between text-white">
        <div className="flex items-center gap-4">
          <span className="text-xl font-semibold">Meadow Admin</span>
          <Link to="/dashboard" className="text-sm text-indigo-200 hover:text-white">
            ← Dashboard
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-indigo-200 font-mono">
            {session?.address.slice(0, 6)}…{session?.address.slice(-4)}
          </span>
          <button onClick={disconnect} className="text-sm text-indigo-200 hover:text-white">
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
