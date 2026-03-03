import type { Environment } from '@meadow/shared-types'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'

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

  if (!application) return null

  return (
    <div className="space-y-4">
      {environments.length > 1 && (
        <div className="flex gap-2">
          {environments.map((env) => (
            <button
              key={env.id}
              type="button"
              onClick={() => selectEnvironment(env.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                activeEnvironmentId === env.id
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'
              }`}
            >
              {env.type}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <p className="text-muted-foreground">Loading&hellip;</p>
      ) : !users?.length ? (
        <div className="rounded-lg border border-dashed border-input p-12 text-center">
          <p className="text-muted-foreground">No end users yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Users will appear here after they authenticate through your application.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted">
              <tr>
                {['ID', 'Identities', 'Status', 'Created', 'Actions'].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-4 py-3 font-mono text-xs text-foreground">{user.id.slice(0, 8)}&hellip;</td>
                  <td className="px-4 py-3 text-xs text-foreground">
                    {user.globalIdentifiers?.map((gi) => (
                      <div key={gi.id} className="font-mono">
                        {gi.scopedIdentifier
                          ? `${gi.scopedIdentifier.slice(0, 8)}\u2026${gi.scopedIdentifier.slice(-6)}`
                          : gi.method}
                      </div>
                    ))}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={user.status as 'active' | 'blocked'}>{user.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    {user.status === 'active' ? (
                      <button
                        onClick={() => mutation.mutate({ userId: user.id, status: 'blocked' })}
                        className="text-xs text-destructive hover:underline"
                      >
                        Block
                      </button>
                    ) : (
                      <button
                        onClick={() => mutation.mutate({ userId: user.id, status: 'active' })}
                        className="text-xs text-primary hover:underline"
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
      )}
    </div>
  )
}
