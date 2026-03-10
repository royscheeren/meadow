import { Link, Outlet, createFileRoute, useRouterState } from '@tanstack/react-router'

import { requireAdmin } from '../../common/guards/admin.guard.js'
import { useSession } from '../../common/context/SessionContext.js'

export const Route = createFileRoute('/admin/_layout')({
  beforeLoad: requireAdmin,
  component: AdminLayout,
})

const navLinks = [
  { to: '/admin', label: 'Overview', exact: true },
  { to: '/admin/tenants', label: 'Tenants' },
  { to: '/admin/access', label: 'Access' },
]

function AdminLayout() {
  const { session, disconnect } = useSession()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary px-6 py-4 flex items-center justify-between text-primary-foreground">
        <div className="flex items-center gap-4">
          <span className="text-xl font-semibold">Meadow Admin</span>
          <Link to="/dashboard" className="text-sm text-primary-foreground/70 hover:text-primary-foreground">
            &larr; Dashboard
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-primary-foreground/70 font-mono">
            {session?.address.slice(0, 6)}&hellip;{session?.address.slice(-4)}
          </span>
          <button onClick={disconnect} className="text-sm text-primary-foreground/70 hover:text-primary-foreground">
            Disconnect
          </button>
        </div>
      </header>

      <div className="flex">
        <nav className="w-56 min-h-[calc(100vh-57px)] bg-background border-r border-border px-3 py-6 space-y-1">
          {navLinks.map(({ to, label, exact }) => {
            const active = exact ? pathname === to : pathname.startsWith(to)
            return (
              <Link
                key={to}
                to={to}
                className={`block px-3 py-2 rounded-md text-sm font-medium ${active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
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
