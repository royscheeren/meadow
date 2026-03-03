import type { Application } from '@meadow/shared-types'
import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import { Badge } from '../../../common/components/ui/Badge.js'
import { useSession } from '../../../common/context/SessionContext.js'
import { useWorkspace } from '../../../common/context/WorkspaceContext.js'
import { queryApplications } from '../../../common/queries/queries.js'

export const Route = createFileRoute('/dashboard/_layout/')({
  component: DashboardHome,
})

function DashboardHome() {
  const { session } = useSession()
  const { data: applications, isLoading } = useQuery(queryApplications())
  const { selectedApplicationId, selectedEnvironmentId, selectApplication } = useWorkspace()

  const totalEnvironments =
    applications?.reduce((count, application) => count + application.environments.length, 0) ?? 0

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-primary/80">Workspace</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground">
            Overview{session?.name ? ` for ${session.name}` : ''}
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Use this overview to jump back into applications and see the current application selection at a glance.
          </p>
          <p className="mt-4 font-mono text-xs text-muted-foreground">{session?.address}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Status</p>
            <p className="mt-3 text-2xl font-semibold capitalize text-foreground">{session?.status || 'offline'}</p>
          </div>
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Applications</p>
            <p className="mt-3 text-2xl font-semibold text-foreground">{applications?.length ?? 0}</p>
          </div>
          <div className="rounded-[24px] border border-border/80 bg-card/80 p-4 col-span-2 sm:col-span-1">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Environments</p>
            <p className="mt-3 text-2xl font-semibold text-foreground">{totalEnvironments}</p>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-[28px] border border-border/80 bg-card/75 shadow-2xl shadow-black/20">
        <div className="flex flex-col gap-4 border-b border-border/80 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Applications at a glance</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Quick access to each application and the environments currently attached to it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/dashboard/applications"
              className="inline-flex items-center rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border hover:bg-background/80"
            >
              Open applications
            </Link>
            <Link
              to="/dashboard/account"
              className="inline-flex items-center rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Workspace settings
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="px-6 py-12 text-sm text-muted-foreground">Loading applications…</div>
        ) : !applications?.length ? (
          <div className="px-6 py-16 text-center">
            <p className="text-base text-foreground">No applications created yet.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Create an application to start wiring environments and user flows into this workspace.
            </p>
            <Link
              to="/dashboard/applications/new"
              className="mt-6 inline-flex items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              New application
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-background/35">
                <tr>
                  {['Application', 'Environments', 'Current selection', 'Updated', 'Open'].map((column) => (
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
                {(applications as Application[]).map((application) => {
                  const activeEnvironment =
                    application.id === selectedApplicationId
                      ? application.environments.find((environment) => environment.id === selectedEnvironmentId)
                      : undefined

                  return (
                    <tr key={application.id} className="transition-colors hover:bg-background/25">
                      <td className="px-5 py-4">
                        <Link
                          to="/dashboard/applications/$id"
                          params={{ id: application.id }}
                          className="font-medium text-foreground transition-colors hover:text-primary"
                        >
                          {application.name}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {(application.tenantId || '').slice(0, 8)}&hellip;
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {application.environments.map((environment) => (
                            <Badge key={environment.id} variant={environment.type}>
                              {environment.type}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {activeEnvironment ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                            <span className="capitalize text-foreground">{activeEnvironment.type}</span>
                          </span>
                        ) : (
                          'Not selected'
                        )}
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
                          {application.id === selectedApplicationId ? 'Open current app' : 'Open application'}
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
