import type { Application, Environment } from '@meadow/shared-types'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Badge } from '../../../../common/components/ui/Badge.js'
import { useWorkspace } from '../../../../common/context/WorkspaceContext.js'
import { queryApplications, queryEndUsers } from '../../../../common/queries/queries.js'

export const Route = createFileRoute('/dashboard/_layout/applications/')({
  component: ApplicationsPage,
})

function ApplicationsPage() {
  const { data: applications, isLoading } = useQuery(queryApplications())
  const { selectedApplicationId, selectApplication } = useWorkspace()
  const [search, setSearch] = useState('')
  const apps = (applications as Application[] | undefined) ?? []
  const environments = apps.flatMap((application) => application.environments ?? [])
  const endUserQueries = useQueries({
    queries: environments.map((environment) => queryEndUsers(environment.id)),
  })

  const userCountByEnvironmentId: Record<string, number> = {}
  const userLoadingByEnvironmentId: Record<string, boolean> = {}

  environments.forEach((environment, index) => {
    const query = endUserQueries[index]
    userCountByEnvironmentId[environment.id] = query?.data?.length ?? 0
    userLoadingByEnvironmentId[environment.id] = query?.isPending ?? false
  })

  const filteredApplications = apps.filter((application) =>
    application.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary/80">Applications</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground">Manage applications</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Review configured clients, registered users, and open an application to work inside its own tabs.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Total</p>
            <p className="mt-3 text-2xl font-semibold text-foreground">{apps.length}</p>
          </div>
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Production</p>
            <p className="mt-3 text-2xl font-semibold text-foreground">
              {
                apps.filter((application) =>
                  application.environments.some((environment) => environment.type === 'production'),
                ).length
              }
            </p>
          </div>
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Development</p>
            <p className="mt-3 text-2xl font-semibold text-foreground">
              {
                apps.filter((application) =>
                  application.environments.some((environment) => environment.type === 'development'),
                ).length
              }
            </p>
          </div>
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Users</p>
            <p className="mt-3 text-2xl font-semibold text-foreground">
              {Object.values(userCountByEnvironmentId).reduce((sum, count) => sum + count, 0)}
            </p>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[28px] border border-border/80 bg-card/75 shadow-2xl shadow-black/20">
        <div className="flex flex-col gap-4 border-b border-border/80 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <label className="relative w-full max-w-xl">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                ⌕
              </span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by application name"
                className="w-full rounded-2xl border border-border/80 bg-background/60 py-3 pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
              />
            </label>
          </div>

          <Link
            to="/dashboard/applications/new"
            className="inline-flex items-center justify-center rounded-2xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            New application
          </Link>
        </div>

        {isLoading ? (
          <div className="px-6 py-12 text-sm text-muted-foreground">Loading applications…</div>
        ) : !filteredApplications.length ? (
          <div className="px-6 py-16 text-center">
            <p className="text-base text-foreground">
              {apps.length ? 'No applications match the current search.' : 'No applications yet.'}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Create the first application or change the current filter to see more results.
            </p>
            <Link
              to="/dashboard/applications/new"
              className="mt-6 inline-flex items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Create application
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-background/35">
                <tr>
                  {['Application', 'Environments', 'Users', 'Coverage', 'Updated', 'Open'].map((column) => (
                    <th
                      key={column}
                      className="px-5 py-4 text-left text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {filteredApplications.map((application) => {
                  const usersLoading = application.environments.some(
                    (environment) => userLoadingByEnvironmentId[environment.id],
                  )
                  const registeredUsers = application.environments.reduce(
                    (sum, environment) => sum + (userCountByEnvironmentId[environment.id] ?? 0),
                    0,
                  )

                  return (
                    <tr key={application.id} className="transition-colors hover:bg-background/25">
                      <td className="px-5 py-4">
                        <p className="font-medium text-foreground">{application.name}</p>
                        <p className="mt-1 font-mono text-xs text-muted-foreground">
                          {application.id.slice(0, 8)}&hellip;
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {application.environments.map((environment: Environment) => (
                            <Badge key={environment.id} variant={environment.type}>
                              {environment.type}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {usersLoading ? 'Loading…' : registeredUsers.toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {application.environments.length > 1 ? 'Multi-environment' : 'Single environment'}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {new Date(application.modifiedAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          to="/dashboard/applications/$id"
                          params={{ id: application.id }}
                          onClick={() => selectApplication(application.id)}
                          className="inline-flex items-center rounded-xl border border-border/80 bg-background/50 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                        >
                          {application.id === selectedApplicationId ? 'Open current app' : 'Open app'}
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
