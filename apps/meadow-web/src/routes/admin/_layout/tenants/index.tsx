import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import type { Tenant, TenantStatus } from '@meadow/shared-types'
import { tenantProfileFields } from '@meadow/shared-types'
import { transitionTenant } from '../../../../common/api/users/index'
import { Badge } from '../../../../common/components/ui/Badge'
import { Button } from '../../../../common/components/ui/Button'
import { queryTenants } from '../../../../common/queries/queries'

export const Route = createFileRoute('/admin/_layout/tenants/')({
  component: AdminTenantsPage,
})

const metadataFields = tenantProfileFields.filter((f) => f.storage === 'metadata').sort((a, b) => a.order - b.order)

function AdminTenantsPage() {
  const qc = useQueryClient()
  const { data: tenants, isLoading } = useQuery(queryTenants())

  const mutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' | 'suspend' | 'archive' }) =>
      transitionTenant(id, action),
    onSuccess: (_, variables) => {
      void qc.invalidateQueries({ queryKey: ['tenants'] })
      void qc.invalidateQueries({ queryKey: ['adminTenant', variables.id] })
    },
  })

  if (isLoading) return <p className="text-muted-foreground">Loading&hellip;</p>

  const headers = ['Address', 'Name', ...metadataFields.map((f) => f.label), 'Status', 'Type', 'Created', 'Actions']

  const getActions = (tenant: Tenant) => {
    if (tenant.type === 'admin') return []

    const actionsByStatus: Record<
      TenantStatus,
      Array<{
        label: string
        action: 'approve' | 'reject' | 'suspend' | 'archive'
        variant?: 'outline' | 'destructive'
      }>
    > = {
      pending: [
        { label: 'Approve', action: 'approve', variant: 'outline' },
        { label: 'Reject', action: 'reject', variant: 'destructive' },
      ],
      approved: [
        { label: 'Suspend', action: 'suspend', variant: 'outline' },
        { label: 'Archive', action: 'archive', variant: 'destructive' },
      ],
      rejected: [],
      suspended: [
        { label: 'Re-approve', action: 'approve', variant: 'outline' },
        { label: 'Archive', action: 'archive', variant: 'destructive' },
      ],
      archived: [],
    }

    return actionsByStatus[tenant.status]
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Tenants</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review tenant state, open a detail view, and run lifecycle actions.
        </p>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted">
            <tr>
              {headers.map((h) => (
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
            {tenants?.map((tenant) => (
              <tr key={tenant.id}>
                <td className="px-4 py-3 font-mono text-xs text-foreground">
                  {(() => {
                    const addr = tenant.globalIdentifiers?.find((gi) => gi.method === 'did:pkh')?.scopedIdentifier ?? ''
                    return addr ? `${addr.slice(0, 8)}\u2026${addr.slice(-6)}` : '\u2014'
                  })()}
                </td>
                <td className="px-4 py-3 text-foreground">{tenant.name || '\u2014'}</td>
                {metadataFields.map((field) => (
                  <td key={field.key} className="px-4 py-3 text-foreground">
                    {((tenant.metadata as Record<string, unknown>)?.[field.key] as string) || '\u2014'}
                  </td>
                ))}
                <td className="px-4 py-3">
                  <Badge variant={tenant.status}>{tenant.status}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground capitalize">{tenant.type}</td>
                <td className="px-4 py-3 text-muted-foreground">{new Date(tenant.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Link to="/admin/tenants/$id" params={{ id: tenant.id }}>
                      <Button variant="ghost" size="sm">
                        Open
                      </Button>
                    </Link>
                    {getActions(tenant).map((action) => (
                      <Button
                        key={action.action}
                        variant={action.variant ?? 'outline'}
                        size="sm"
                        onClick={() => mutation.mutate({ id: tenant.id, action: action.action })}
                        disabled={mutation.isPending}
                      >
                        {action.label}
                      </Button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
