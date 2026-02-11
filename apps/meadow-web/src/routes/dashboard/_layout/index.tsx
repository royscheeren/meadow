import { Link, createFileRoute } from '@tanstack/react-router'

import { useSession } from '../../../common/context/SessionContext.js'

export const Route = createFileRoute('/dashboard/_layout/')({
  component: DashboardHome,
})

function DashboardHome() {
  const { session } = useSession()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">
          Welcome{session?.name ? `, ${session.name}` : ''}
        </h1>
        <p className="mt-1 text-muted-foreground font-mono text-sm">{session?.address}</p>
      </div>

      {session?.status === 'pending' && (
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4 text-sm text-yellow-800">
          Your account is pending approval by an administrator.
        </div>
      )}

      {session?.status === 'approved' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            to="/dashboard/applications"
            className="block rounded-lg border border-border bg-card p-6 hover:border-primary/40 transition-colors"
          >
            <h2 className="font-medium text-foreground">Applications</h2>
            <p className="mt-1 text-sm text-muted-foreground">Manage your OAuth2 / OIDC applications</p>
          </Link>
          <Link
            to="/dashboard/account"
            className="block rounded-lg border border-border bg-card p-6 hover:border-primary/40 transition-colors"
          >
            <h2 className="font-medium text-foreground">Account</h2>
            <p className="mt-1 text-sm text-muted-foreground">Update your profile settings</p>
          </Link>
        </div>
      )}
    </div>
  )
}
