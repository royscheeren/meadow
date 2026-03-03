import { useQuery } from '@tanstack/react-query'
import { Link, Outlet, createFileRoute, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'

import { TopBar } from '../../common/components/TopBar.js'
import { useSession } from '../../common/context/SessionContext.js'
import { WorkspaceProvider, useWorkspace } from '../../common/context/WorkspaceContext.js'
import { requireAuth } from '../../common/guards/auth.guard.js'
import { queryApplications } from '../../common/queries/queries.js'

export const Route = createFileRoute('/dashboard/_layout')({
  beforeLoad: requireAuth,
  component: DashboardLayoutWrapper,
})

function DashboardLayoutWrapper() {
  return (
    <WorkspaceProvider>
      <DashboardLayout />
    </WorkspaceProvider>
  )
}

function WorkspaceSync() {
  const { data: applications } = useQuery(queryApplications())
  const { setApplications } = useWorkspace()

  useEffect(() => {
    if (applications) setApplications(applications)
  }, [applications, setApplications])

  return null
}

function DashboardLayout() {
  const { session } = useSession()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { selectedApplicationId } = useWorkspace()
  const routeApplicationId = pathname.match(/^\/dashboard\/applications\/([^/]+)$/)?.[1] ?? null
  const activeApplicationId = routeApplicationId ?? selectedApplicationId
  const isApplicationContext =
    Boolean(activeApplicationId) &&
    (pathname.startsWith('/dashboard/applications/') || pathname.startsWith('/dashboard/users'))

  const navLinks =
    isApplicationContext && activeApplicationId
      ? [
          { to: `/dashboard/applications/${activeApplicationId}`, label: 'Overview', exact: true },
          { to: '/dashboard/users', label: 'Users', exact: true },
        ]
      : [
          { to: '/dashboard/applications', label: 'Applications' },
          { to: '/dashboard/account', label: 'Settings', exact: true },
        ]

  return (
    <div className="flex h-screen flex-col bg-background">
      <WorkspaceSync />
      {session?.status === 'pending' && (
        <div className="bg-yellow-500/20 text-yellow-300 border-b border-yellow-500/30 text-center text-sm font-medium py-2 px-4">
          Your account is pending approval by an administrator.
        </div>
      )}
      <TopBar
        brand="meadow"
        navLinks={navLinks}
        extra={
          session?.role === 'admin' ? (
            <Link
              to="/admin"
              className="inline-flex items-center rounded-full border border-border/70 bg-card/80 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border hover:bg-card"
            >
              Admin panel
            </Link>
          ) : undefined
        }
      />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
