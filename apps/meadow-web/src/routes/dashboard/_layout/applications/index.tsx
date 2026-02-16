import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import type { Application, Environment } from '@meadow/shared-types'

import { queryApplications } from '../../../../common/queries/queries.js'
import { Badge } from '../../../../common/components/ui/Badge.js'

export const Route = createFileRoute('/dashboard/_layout/applications/')({
  component: ApplicationsPage,
})

function ApplicationsPage() {
  const { data: applications, isLoading } = useQuery(queryApplications())

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Applications</h1>
        <Link
          to="/dashboard/applications/new"
          className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
        >
          New Application
        </Link>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : !applications?.length ? (
        <div className="rounded-lg border border-dashed border-input p-12 text-center">
          <p className="text-muted-foreground">No applications yet.</p>
          <Link to="/dashboard/applications/new" className="mt-2 text-sm text-primary hover:underline">
            Create your first application
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {(applications as Application[]).map(app => (
            <Link
              key={app.id}
              to="/dashboard/applications/$id"
              params={{ id: app.id }}
              className="block rounded-lg border border-border p-4 hover:border-primary/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">{app.name}</span>
                <div className="flex items-center gap-2">
                  {app.environments?.map((env: Environment) => (
                    <Badge key={env.id} variant={env.type}>
                      {env.type}
                    </Badge>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
