import { useState, useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Environment } from '@meadow/shared-types'

import { fetchApplicationById } from '../../../../../common/api/applications/index.js'
import { fetchEndUsers, updateEndUserStatus } from '../../../../../common/api/users/index.js'
import { Badge } from '../../../../../common/components/ui/Badge.js'

export const Route = createFileRoute('/dashboard/_layout/applications/$id/users')({
  component: UsersTab,
})

function UsersTab() {
  const { id } = Route.useParams()
  const qc = useQueryClient()
  const [selectedEnvId, setSelectedEnvId] = useState<string | null>(null)

  const { data: application } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => fetchApplicationById(id),
  })

  const environments: Environment[] = application?.environments ?? []

  // Default to development environment once loaded
  useEffect(() => {
    if (environments.length && !selectedEnvId) {
      const dev = environments.find(e => e.type === 'development')
      setSelectedEnvId(dev?.id ?? environments[0].id)
    }
  }, [environments, selectedEnvId])

  const { data: users, isLoading } = useQuery({
    queryKey: ['endUsers', selectedEnvId],
    queryFn: () => fetchEndUsers(selectedEnvId!),
    enabled: !!selectedEnvId,
  })

  const mutation = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: 'active' | 'blocked' }) =>
      updateEndUserStatus(selectedEnvId!, userId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['endUsers', selectedEnvId] }),
  })

  if (!application) return null

  return (
    <div className="space-y-4">
      {/* Environment switcher */}
      {environments.length > 1 && (
        <div className="flex gap-2">
          {environments.map(env => (
            <button
              key={env.id}
              type="button"
              onClick={() => setSelectedEnvId(env.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                selectedEnvId === env.id
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'
              }`}
            >
              {env.type}
            </button>
          ))}
        </div>
      )}

      {/* Users table */}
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
                    {user.globalIdentifiers?.map(gi => (
                      <div key={gi.id} className="font-mono">
                        {gi.scopedIdentifier
                          ? `${gi.scopedIdentifier.slice(0, 8)}\u2026${gi.scopedIdentifier.slice(-6)}`
                          : gi.method}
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
