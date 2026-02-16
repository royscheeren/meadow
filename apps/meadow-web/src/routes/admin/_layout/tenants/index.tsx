import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { tenantProfileFields } from '@meadow/shared-types'
import { updateTenantStatus } from '../../../../common/api/users/index.js'
import { queryTenants } from '../../../../common/queries/queries.js'
import { Badge } from '../../../../common/components/ui/Badge.js'

export const Route = createFileRoute('/admin/_layout/tenants/')({
  component: AdminTenantsPage,
})

const metadataFields = tenantProfileFields
  .filter(f => f.storage === 'metadata')
  .sort((a, b) => a.order - b.order)

function AdminTenantsPage() {
  const qc = useQueryClient()
  const { data: tenants, isLoading } = useQuery(queryTenants())

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'rejected' }) =>
      updateTenantStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tenants'] }),
  })

  if (isLoading) return <p className="text-muted-foreground">Loading&hellip;</p>

  const headers = [
    'Address',
    'Name',
    ...metadataFields.map(f => f.label),
    'Status',
    'Type',
    'Actions',
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-foreground">Tenants</h1>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted">
            <tr>
              {headers.map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tenants?.map(tenant => (
              <tr key={tenant.id}>
                <td className="px-4 py-3 font-mono text-xs text-foreground">
                  {(() => {
                    const addr = tenant.globalIdentifiers?.find(gi => gi.method === 'did:pkh')?.scopedIdentifier ?? ''
                    return addr ? `${addr.slice(0, 8)}\u2026${addr.slice(-6)}` : '\u2014'
                  })()}
                </td>
                <td className="px-4 py-3 text-foreground">{tenant.name || '\u2014'}</td>
                {metadataFields.map(field => (
                  <td key={field.key} className="px-4 py-3 text-foreground">
                    {(tenant.metadata as Record<string, unknown>)?.[field.key] as string || '\u2014'}
                  </td>
                ))}
                <td className="px-4 py-3">
                  <Badge variant={tenant.status as 'pending' | 'approved' | 'rejected'}>
                    {tenant.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground capitalize">{tenant.type}</td>
                <td className="px-4 py-3 space-x-2">
                  {tenant.type !== 'admin' && (
                    <>
                      {tenant.status !== 'approved' && (
                        <button
                          onClick={() => mutation.mutate({ id: tenant.id, status: 'approved' })}
                          className="text-xs text-primary hover:underline"
                        >
                          Approve
                        </button>
                      )}
                      {tenant.status !== 'rejected' && (
                        <button
                          onClick={() => mutation.mutate({ id: tenant.id, status: 'rejected' })}
                          className="text-xs text-destructive hover:underline"
                        >
                          Reject
                        </button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
