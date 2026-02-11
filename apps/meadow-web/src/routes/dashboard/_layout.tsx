import { Link, Outlet, createFileRoute, useRouterState } from '@tanstack/react-router'

import { requireAuth } from '../../common/guards/auth.guard.js'
import { useSession } from '../../common/context/SessionContext.js'
import { ThemeToggle } from '../../common/components/ThemeToggle.js'

export const Route = createFileRoute('/dashboard/_layout')({
  beforeLoad: requireAuth,
  component: DashboardLayout,
})

const navLinks = [
  { to: '/dashboard', label: 'Home', exact: true },
  { to: '/dashboard/applications', label: 'Applications' },
  { to: '/dashboard/account', label: 'Account' },
]

function DashboardLayout() {
  const { session, disconnect } = useSession()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between">
        <span className="text-xl font-semibold text-foreground">Meadow</span>
        <div className="flex items-center gap-4">
          {session?.role === 'god' && (
            <Link to="/admin" className="text-sm text-primary hover:underline">
              Admin
            </Link>
          )}
          <span className="text-sm text-muted-foreground font-mono">
            {session?.address.slice(0, 6)}…{session?.address.slice(-4)}
          </span>
          <ThemeToggle className="text-muted-foreground hover:text-foreground" />
          <button onClick={disconnect} className="text-sm text-muted-foreground hover:text-foreground">
            Disconnect
          </button>
        </div>
      </header>

      <div className="flex">
        <nav className="w-56 min-h-[calc(100vh-57px)] bg-card border-r border-border px-3 py-6 space-y-1">
          {navLinks.map(({ to, label, exact }) => {
            const active = exact ? pathname === to : pathname.startsWith(to)
            return (
              <Link
                key={to}
                to={to}
                className={`block px-3 py-2 rounded-md text-sm font-medium ${active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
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
