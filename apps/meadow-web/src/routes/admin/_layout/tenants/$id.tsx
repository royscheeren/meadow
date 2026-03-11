import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'

import type { TenantStatus } from '@meadow/shared-types'
import { transitionTenant, updateAdminTenantProfile } from '../../../../common/api/users/index'
import { ProfileForm } from '../../../../common/components/ProfileForm'
import { TenantEntitlementsManager } from '../../../../common/components/TenantEntitlementsManager'
import { Badge } from '../../../../common/components/ui/Badge'
import { Button } from '../../../../common/components/ui/Button'
import { queryAdminTenant } from '../../../../common/queries/queries'
import { formatDate } from '../../../../common/utils/access'

export const Route = createFileRoute('/admin/_layout/tenants/$id')({
  component: AdminTenantDetailPage,
})

const transitionActionsByStatus: Record<
  TenantStatus,
  Array<{ label: string; action: 'approve' | 'reject' | 'suspend' | 'archive'; variant?: 'outline' | 'destructive' }>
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

function AdminTenantDetailPage() {
  const { id } = Route.useParams()
  const qc = useQueryClient()
  const { data: tenant, isLoading, error } = useQuery(queryAdminTenant(id))

  const invalidateTenant = () => {
    void qc.invalidateQueries({ queryKey: ['tenants'] })
    void qc.invalidateQueries({ queryKey: ['adminTenant', id] })
  }

  const saveProfileMutation = useMutation({
    mutationFn: (input: { metadata?: Record<string, unknown>; [key: string]: unknown }) =>
      updateAdminTenantProfile(id, input),
    onSuccess: () => {
      invalidateTenant()
    },
  })

  const transitionMutation = useMutation({
    mutationFn: (action: 'approve' | 'reject' | 'suspend' | 'archive') => transitionTenant(id, action),
    onSuccess: () => {
      invalidateTenant()
    },
  })

  if (isLoading) return <p className="text-muted-foreground">Loading tenant…</p>
  if (error) return <p className="text-destructive">{error.message}</p>
  if (!tenant) return <p className="text-muted-foreground">Tenant not found.</p>

  const isProtected = tenant.type === 'admin'
  const tenantAddress = tenant.globalIdentifiers?.find(
    (identifier) => identifier.method === 'did:pkh',
  )?.scopedIdentifier
  const actions = isProtected ? [] : transitionActionsByStatus[tenant.status]

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-6">
        <div>
          <Link to="/admin/tenants" className="text-sm text-primary hover:underline">
            &larr; Back to tenants
          </Link>
          <h1 className="mt-3 text-3xl font-semibold text-foreground">{tenant.name || 'Unnamed tenant'}</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Review the tenant profile, run lifecycle transitions, and manage access entitlements.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Badge variant={tenant.status}>{tenant.status}</Badge>
          <Badge variant="neutral">{tenant.type}</Badge>
          {actions.map((action) => (
            <Button
              key={action.action}
              variant={action.variant ?? 'outline'}
              size="sm"
              onClick={() => transitionMutation.mutate(action.action)}
              disabled={transitionMutation.isPending}
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Overview</h2>
            <p className="mt-1 text-sm text-muted-foreground">Core tenant identity and lifecycle state.</p>
          </div>
          {isProtected && (
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">
              This is a protected admin tenant. Management actions are read-only.
            </div>
          )}
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-border bg-background/70 p-4">
            <dt className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Tenant ID</dt>
            <dd className="mt-2 break-all font-mono text-xs text-foreground">{tenant.id}</dd>
          </div>
          <div className="rounded-lg border border-border bg-background/70 p-4">
            <dt className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Wallet</dt>
            <dd className="mt-2 break-all font-mono text-xs text-foreground">{tenantAddress ?? '—'}</dd>
          </div>
          <div className="rounded-lg border border-border bg-background/70 p-4">
            <dt className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Created</dt>
            <dd className="mt-2 text-sm text-foreground">{formatDate(tenant.createdAt)}</dd>
          </div>
          <div className="rounded-lg border border-border bg-background/70 p-4">
            <dt className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Updated</dt>
            <dd className="mt-2 text-sm text-foreground">{formatDate(tenant.modifiedAt)}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Profile</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Edit all shared tenant profile fields from the admin surface.
            </p>
          </div>
        </div>

        <div className="mt-6 max-w-2xl">
          <ProfileForm
            key={`${tenant.id}:${String(tenant.modifiedAt)}`}
            tenant={tenant}
            onSubmit={(values) => saveProfileMutation.mutate(values)}
            isPending={saveProfileMutation.isPending}
            disabled={isProtected}
          />
        </div>
      </section>

      <TenantEntitlementsManager tenantId={tenant.id} readOnly={isProtected} />
    </div>
  )
}
