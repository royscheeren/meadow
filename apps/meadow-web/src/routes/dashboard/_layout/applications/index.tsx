import { Link, createFileRoute } from '@tanstack/react-router'
import { useQueries, useQuery } from '@tanstack/react-query'
import type { Application } from '@meadow/shared-types'
import { useMemo } from 'react'

import { queryApplications, queryEndUsers } from '../../../../common/queries/queries.js'
import { Badge } from '../../../../common/components/ui/Badge.js'

export const Route = createFileRoute('/dashboard/_layout/applications/')({
  component: ApplicationsPage,
})

function ApplicationsPage() {
  const { data: applications, isLoading } = useQuery(queryApplications())
  const apps = (applications as Application[] | undefined) ?? []
  const environments = useMemo(
    () => apps.flatMap(app => app.environments ?? []),
    [apps],
  )

  const endUserQueries = useQueries({
    queries: environments.map(env => queryEndUsers(env.id)),
  })

  const userCountByEnvironmentId = useMemo(() => {
    const counts: Record<string, number> = {}
    const loading: Record<string, boolean> = {}

    environments.forEach((env, index) => {
      const query = endUserQueries[index]
      counts[env.id] = query?.data?.length ?? 0
      loading[env.id] = query?.isPending ?? false
    })

    return { counts, loading }
  }, [environments, endUserQueries])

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
      ) : !apps.length ? (
        <div className="rounded-lg border border-dashed border-input p-12 text-center">
          <p className="text-muted-foreground">No applications yet.</p>
          <Link to="/dashboard/applications/new" className="mt-2 text-sm text-primary hover:underline">
            Create your first application
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {apps.map(app => {
            const envs = app.environments ?? []
            const usersLoading = envs.some(env => userCountByEnvironmentId.loading[env.id])
            const registeredUsers = envs.reduce(
              (sum, env) => sum + (userCountByEnvironmentId.counts[env.id] ?? 0),
              0,
            )

            return (
              <Link
                key={app.id}
                to="/dashboard/applications/$id"
                params={{ id: app.id }}
                className="block rounded-lg border border-border bg-card p-5 hover:border-primary/40 transition-colors"
              >
                <h2 className="font-medium text-foreground">{app.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">Manage settings and environments</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {envs.length ? (
                    envs.map(env => (
                      <Badge key={env.id} variant={env.type}>
                        {env.type}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="neutral">No environments</Badge>
                  )}
                  <Badge variant="neutral">
                    Registered users: {usersLoading ? '...' : registeredUsers}
                  </Badge>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
