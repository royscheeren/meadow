import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'

import { queryTenants } from '../../../common/queries/queries.js'

export const Route = createFileRoute('/admin/_layout/')({
  component: AdminOverview,
})

function AdminOverview() {
  const { data: tenants } = useQuery(queryTenants())

  const pending = tenants?.filter(t => t.status === 'pending').length ?? 0
  const approved = tenants?.filter(t => t.status === 'approved').length ?? 0

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-foreground">Overview</h1>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-border bg-card p-6">
          <p className="text-3xl font-bold text-foreground">{approved}</p>
          <p className="mt-1 text-sm text-muted-foreground">Approved tenants</p>
        </div>
        <div className="rounded-lg border border-yellow-500/30 bg-card p-6">
          <p className="text-3xl font-bold text-yellow-400">{pending}</p>
          <p className="mt-1 text-sm text-muted-foreground">Pending approval</p>
          {pending > 0 && (
            <Link to="/admin/tenants" className="mt-2 text-xs text-primary hover:underline">
              Review &rarr;
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
