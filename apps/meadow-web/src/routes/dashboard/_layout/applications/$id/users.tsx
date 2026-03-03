import type { Environment } from '@meadow/shared-types'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { fetchApplicationById } from '../../../../../common/api/applications/index.js'
import { fetchEndUsers, updateEndUserStatus } from '../../../../../common/api/users/index.js'
import { Badge } from '../../../../../common/components/ui/Badge.js'
import { useWorkspace } from '../../../../../common/context/WorkspaceContext.js'

export const Route = createFileRoute('/dashboard/_layout/applications/$id/users')({
  component: UsersTab,
})

function UsersTab() {
  const { id } = Route.useParams()
  const qc = useQueryClient()
  const { selectedEnvironmentId, selectEnvironment } = useWorkspace()
  const [search, setSearch] = useState('')

  const { data: application } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => fetchApplicationById(id),
  })

  const environments: Environment[] = application?.environments ?? []
  const activeEnvironmentId =
    environments.find((environment) => environment.id === selectedEnvironmentId)?.id ??
    environments.find((environment) => environment.type === 'development')?.id ??
    environments[0]?.id ??
    null

  useEffect(() => {
    if (activeEnvironmentId && activeEnvironmentId !== selectedEnvironmentId) {
      selectEnvironment(activeEnvironmentId)
    }
  }, [activeEnvironmentId, selectedEnvironmentId, selectEnvironment])

  const { data: users, isLoading } = useQuery({
    queryKey: ['endUsers', activeEnvironmentId],
    queryFn: () => fetchEndUsers(activeEnvironmentId!),
    enabled: !!activeEnvironmentId,
  })

  const mutation = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: 'active' | 'blocked' }) =>
      updateEndUserStatus(activeEnvironmentId!, userId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['endUsers', activeEnvironmentId] }),
  })

  const filteredUsers = users?.filter((user) => {
    const query = search.trim().toLowerCase()
    if (!query) return true

    return (
      user.id.toLowerCase().includes(query) ||
      Boolean(
        user.globalIdentifiers?.some((identifier) =>
          (identifier.scopedIdentifier || identifier.method || '').toLowerCase().includes(query),
        ),
      )
    )
  })

  if (!application) return null

  return (
    <div className="space-y-8">
      {environments.length > 1 && (
        <div className="flex gap-2">
          {environments.map((environment) => (
            <button
              key={environment.id}
              type="button"
              onClick={() => selectEnvironment(environment.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeEnvironmentId === environment.id
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground'
              }`}
            >
              {environment.type}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-[28px] border border-border/80 bg-card/75 px-6 py-12 text-sm text-muted-foreground">
          Loading users…
        </div>
      ) : !filteredUsers?.length ? (
        <div className="rounded-[28px] border border-dashed border-input/80 bg-card/40 px-6 py-16 text-center">
          <p className="text-base text-foreground">
            {users?.length ? 'No users match the current search.' : 'No end users yet.'}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Users will appear here after they authenticate through your application.
          </p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-[28px] border border-border/80 bg-card/75 shadow-2xl shadow-black/20">
          <div className="flex flex-col gap-4 border-b border-border/80 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <label className="relative w-full max-w-xl">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                ⌕
              </span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by user id or identity"
                className="w-full rounded-2xl border border-border/80 bg-background/60 py-3 pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
              />
            </label>
            <div className="inline-flex items-center rounded-2xl border border-border/80 bg-background/50 px-4 py-3 text-sm text-muted-foreground">
              Selected environment
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border/80 text-sm">
              <thead className="bg-background/35">
                <tr>
                  {['ID', 'Identities', 'Status', 'Created', 'Actions'].map((header) => (
                    <th
                      key={header}
                      className="px-5 py-4 text-left text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="transition-colors hover:bg-background/25">
                    <td className="px-5 py-4 font-mono text-xs text-foreground">{user.id.slice(0, 8)}&hellip;</td>
                    <td className="px-5 py-4 text-xs text-foreground">
                      {user.globalIdentifiers?.map((identifier) => (
                        <div key={identifier.id} className="font-mono leading-6">
                          {identifier.scopedIdentifier
                            ? `${identifier.scopedIdentifier.slice(0, 8)}\u2026${identifier.scopedIdentifier.slice(-6)}`
                            : identifier.method}
                        </div>
                      ))}
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={user.status as 'active' | 'blocked'}>{user.status}</Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4">
                      {user.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => mutation.mutate({ userId: user.id, status: 'blocked' })}
                          className="inline-flex items-center rounded-xl border border-destructive/30 px-3 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                        >
                          Block
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => mutation.mutate({ userId: user.id, status: 'active' })}
                          className="inline-flex items-center rounded-xl border border-primary/30 px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                        >
                          Unblock
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
