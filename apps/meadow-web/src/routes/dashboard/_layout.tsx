import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'

import { requireAuth } from '../../common/guards/auth.guard.js'
import { useSession } from '../../common/context/SessionContext.js'
import { Sidebar } from '../../common/components/Sidebar.js'
import { TopBar } from '../../common/components/TopBar.js'
import { WorkspaceProvider, useWorkspace } from '../../common/context/WorkspaceContext.js'
import { queryApplications } from '../../common/queries/queries.js'

export const Route = createFileRoute('/dashboard/_layout')({
  beforeLoad: requireAuth,
  component: DashboardLayoutWrapper,
})

const navLinks = [
  { to: '/dashboard', label: 'Home', exact: true },
  { to: '/dashboard/applications', label: 'Applications' },
  { to: '/dashboard/users', label: 'Users' },
  { to: '/dashboard/account', label: 'Account' },
]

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

  return (
    <div className="flex flex-col h-screen bg-background">
      <WorkspaceSync />
      {session?.status === 'pending' && (
        <div className="bg-yellow-500/20 text-yellow-300 border-b border-yellow-500/30 text-center text-sm font-medium py-2 px-4">
          Your account is pending approval by an administrator.
        </div>
      )}
      <TopBar />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          brand="Meadow"
          navLinks={navLinks}
          extra={
            session?.role === 'admin' ? (
              <Link
                to="/admin"
                className="block px-3 py-2 mt-4 rounded-md text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground border-t border-border pt-4"
              >
                Admin Panel
              </Link>
            ) : undefined
          }
        />

        <main className="flex-1 overflow-y-auto">
          <div className="p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
