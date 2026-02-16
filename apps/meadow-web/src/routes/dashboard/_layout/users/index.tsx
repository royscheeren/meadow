import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { updateEndUserStatus } from '../../../../common/api/users/index.js'
import { queryEndUsers } from '../../../../common/queries/queries.js'
import { useWorkspace } from '../../../../common/context/WorkspaceContext.js'
import { Badge } from '../../../../common/components/ui/Badge.js'

export const Route = createFileRoute('/dashboard/_layout/users/')({
  component: EndUsersPage,
})

function EndUsersPage() {
  const qc = useQueryClient()
  const { selectedEnvironmentId } = useWorkspace()

  const { data: users, isLoading } = useQuery(queryEndUsers(selectedEnvironmentId ?? ''))

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'blocked' }) =>
      updateEndUserStatus(selectedEnvironmentId ?? '', id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['endUsers', selectedEnvironmentId] }),
  })

  if (!selectedEnvironmentId) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-foreground">Users</h1>
        <div className="rounded-lg border border-dashed border-input p-12 text-center">
          <p className="text-muted-foreground">Select an application and environment to view users.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-foreground">Users</h1>

      {isLoading ? (
        <p className="text-muted-foreground">Loading&hellip;</p>
      ) : !users?.length ? (
        <div className="rounded-lg border border-dashed border-input p-12 text-center">
          <p className="text-muted-foreground">No end users yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Users will appear here after they authenticate through your applications.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted">
              <tr>
                {['ID', 'Identities', 'Status', 'Created', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map(user => (
                <tr key={user.id}>
                  <td className="px-4 py-3 font-mono text-xs text-foreground">
                    {user.id.slice(0, 8)}&hellip;
                  </td>
                  <td className="px-4 py-3 text-xs text-foreground">
                    {user.globalIdentifiers?.map(id => (
                      <div key={id.id} className="font-mono">
                        {id.scopedIdentifier
                          ? `${id.scopedIdentifier.slice(0, 8)}\u2026${id.scopedIdentifier.slice(-6)}`
                          : id.method}
                      </div>
                    ))}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={user.status as 'active' | 'blocked'}>
                      {user.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    {user.status === 'active' ? (
                      <button
                        onClick={() => mutation.mutate({ id: user.id, status: 'blocked' })}
                        className="text-xs text-destructive hover:underline"
                      >
                        Block
                      </button>
                    ) : (
                      <button
                        onClick={() => mutation.mutate({ id: user.id, status: 'active' })}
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
