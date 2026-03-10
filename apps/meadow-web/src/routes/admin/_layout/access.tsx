import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { ServiceName, TenantEntitlement } from '@meadow/shared-types'
import {
  createServiceApiKey,
  createTenantEntitlement,
  deleteTenantEntitlement,
  rotateServiceApiKey,
  revokeServiceApiKey,
  updateTenantEntitlement,
} from '../../../common/api/authz/index'
import { Badge } from '../../../common/components/ui/Badge'
import { Button } from '../../../common/components/ui/Button'
import { FieldGroup } from '../../../common/components/ui/FieldGroup'
import { Input } from '../../../common/components/ui/Input'
import { Select } from '../../../common/components/ui/Select'
import { queryServiceApiKeys, queryTenantEntitlements, queryTenants } from '../../../common/queries/queries'
import {
  emptyEntitlementForm,
  emptyServiceKeyForm,
  entitlementToFormState,
  formatDate,
  toServiceApiKeyPayload,
  toTenantEntitlementPayload,
} from '../../../common/utils/access'

export const Route = createFileRoute('/admin/_layout/access')({
  component: AdminAccessPage,
})

const serviceNames: ServiceName[] = ['harbour', 'gatehouse', 'wallet']

function AdminAccessPage() {
  const qc = useQueryClient()
  const { data: serviceKeys, isLoading: isLoadingServiceKeys } = useQuery(queryServiceApiKeys())
  const { data: tenants, isLoading: isLoadingTenants } = useQuery(queryTenants())

  const [selectedTenantId, setSelectedTenantId] = useState('')
  const [latestApiKey, setLatestApiKey] = useState<string | null>(null)
  const [editingEntitlement, setEditingEntitlement] = useState<TenantEntitlement | null>(null)
  const [keyForm, setKeyForm] = useState(emptyServiceKeyForm)
  const [entitlementForm, setEntitlementForm] = useState(emptyEntitlementForm)

  useEffect(() => {
    if (!selectedTenantId && tenants?.length) {
      setSelectedTenantId(tenants[0].id)
    }
  }, [selectedTenantId, tenants])

  const { data: entitlements, isLoading: isLoadingEntitlements } = useQuery(
    queryTenantEntitlements(selectedTenantId),
  )

  const invalidateServiceKeys = () => qc.invalidateQueries({ queryKey: ['serviceApiKeys'] })
  const invalidateEntitlements = () =>
    qc.invalidateQueries({ queryKey: ['tenantEntitlements', selectedTenantId] })

  const createKeyMutation = useMutation({
    mutationFn: () => createServiceApiKey(toServiceApiKeyPayload(keyForm)),
    onSuccess: result => {
      if (!result) return
      setLatestApiKey(result.apiKey)
      void invalidateServiceKeys()
    },
  })

  const rotateKeyMutation = useMutation({
    mutationFn: (id: string) => rotateServiceApiKey(id),
    onSuccess: result => {
      if (!result) return
      setLatestApiKey(result.apiKey)
      void invalidateServiceKeys()
    },
  })

  const revokeKeyMutation = useMutation({
    mutationFn: (id: string) => revokeServiceApiKey(id),
    onSuccess: () => {
      void invalidateServiceKeys()
    },
  })

  const saveEntitlementMutation = useMutation({
    mutationFn: async () => {
      const payload = toTenantEntitlementPayload(entitlementForm)

      if (editingEntitlement) {
        return updateTenantEntitlement(selectedTenantId, editingEntitlement.id, payload)
      }

      return createTenantEntitlement(selectedTenantId, payload)
    },
    onSuccess: () => {
      setEditingEntitlement(null)
      setEntitlementForm(emptyEntitlementForm)
      void invalidateEntitlements()
    },
  })

  const deleteEntitlementMutation = useMutation({
    mutationFn: (id: string) => deleteTenantEntitlement(selectedTenantId, id),
    onSuccess: () => {
      void invalidateEntitlements()
    },
  })

  const startEdit = (entitlement: TenantEntitlement) => {
    setEditingEntitlement(entitlement)
    setEntitlementForm(entitlementToFormState(entitlement))
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Access</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage internal service keys and tenant product entitlements.
          </p>
        </div>
        {latestApiKey && (
          <div className="max-w-xl rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-wide text-yellow-300">Raw API key</p>
            <p className="mt-2 break-all font-mono text-xs text-foreground">{latestApiKey}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              This value is only returned at creation or rotation time.
            </p>
          </div>
        )}
      </div>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Service Keys</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              One service key per caller and environment. Rotate instead of sharing.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <FieldGroup label="Service" required>
            <Select
              value={keyForm.serviceName}
              onChange={e => setKeyForm(current => ({ ...current, serviceName: e.target.value as ServiceName }))}
            >
              {serviceNames.map(service => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup label="Environment" required>
            <Input
              value={keyForm.environment}
              onChange={e => setKeyForm(current => ({ ...current, environment: e.target.value }))}
              placeholder="development"
            />
          </FieldGroup>
          <FieldGroup label="Expires At">
            <Input
              type="datetime-local"
              value={keyForm.expiresAt}
              onChange={e => setKeyForm(current => ({ ...current, expiresAt: e.target.value }))}
            />
          </FieldGroup>
          <div className="flex items-end">
            <Button
              onClick={() => createKeyMutation.mutate()}
              disabled={!keyForm.environment || createKeyMutation.isPending}
              className="w-full"
            >
              {createKeyMutation.isPending ? 'Creating…' : 'Create Key'}
            </Button>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border border-border">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted">
              <tr>
                {['Service', 'Environment', 'Prefix', 'Status', 'Last Used', 'Expires', 'Actions'].map(header => (
                  <th key={header} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoadingServiceKeys ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                    Loading service keys…
                  </td>
                </tr>
              ) : serviceKeys?.length ? (
                serviceKeys.map(key => (
                  <tr key={key.id}>
                    <td className="px-4 py-3 text-foreground">{key.serviceName}</td>
                    <td className="px-4 py-3 text-foreground">{key.environment}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{key.keyPrefix}</td>
                    <td className="px-4 py-3">
                      <Badge variant={key.status}>{key.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(key.lastUsedAt)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(key.expiresAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => rotateKeyMutation.mutate(key.id)}
                          disabled={key.status === 'revoked' || rotateKeyMutation.isPending}
                        >
                          Rotate
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => revokeKeyMutation.mutate(key.id)}
                          disabled={key.status === 'revoked' || revokeKeyMutation.isPending}
                        >
                          Revoke
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                    No service keys yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Tenant Entitlements</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manual product flags per tenant and service, with optional action overrides.
            </p>
          </div>
          <div className="min-w-72">
            <FieldGroup label="Tenant" required>
              <Select
                value={selectedTenantId}
                onChange={e => {
                  setSelectedTenantId(e.target.value)
                  setEditingEntitlement(null)
                  setEntitlementForm(emptyEntitlementForm)
                }}
              >
                {isLoadingTenants ? (
                  <option value="">Loading…</option>
                ) : (
                  <>
                    <option value="">Select tenant</option>
                    {tenants?.map(tenant => (
                      <option key={tenant.id} value={tenant.id}>
                        {tenant.name || tenant.id}
                      </option>
                    ))}
                  </>
                )}
              </Select>
            </FieldGroup>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-5">
          <FieldGroup label="Service" required>
            <Select
              value={entitlementForm.serviceName}
              onChange={e => setEntitlementForm(current => ({ ...current, serviceName: e.target.value as ServiceName }))}
            >
              {serviceNames.map(service => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </Select>
          </FieldGroup>
          <FieldGroup label="Product Code" required>
            <Input
              value={entitlementForm.productCode}
              onChange={e => setEntitlementForm(current => ({ ...current, productCode: e.target.value }))}
              placeholder="harbour_core"
            />
          </FieldGroup>
          <FieldGroup label="Action Override">
            <Input
              value={entitlementForm.action}
              onChange={e => setEntitlementForm(current => ({ ...current, action: e.target.value }))}
              placeholder="report.delete"
            />
          </FieldGroup>
          <FieldGroup label="Effect">
            <Select
              value={entitlementForm.effect}
              onChange={e => setEntitlementForm(current => ({ ...current, effect: e.target.value as 'allow' | 'deny' }))}
            >
              <option value="allow">allow</option>
              <option value="deny">deny</option>
            </Select>
          </FieldGroup>
          <FieldGroup label="Status">
            <Select
              value={entitlementForm.status}
              onChange={e => setEntitlementForm(current => ({ ...current, status: e.target.value as 'active' | 'inactive' }))}
            >
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </Select>
          </FieldGroup>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto_auto]">
          <FieldGroup label="Expires At">
            <Input
              type="datetime-local"
              value={entitlementForm.expiresAt}
              onChange={e => setEntitlementForm(current => ({ ...current, expiresAt: e.target.value }))}
            />
          </FieldGroup>
          <div className="flex items-end">
            <Button
              onClick={() => saveEntitlementMutation.mutate()}
              disabled={!selectedTenantId || !entitlementForm.productCode || saveEntitlementMutation.isPending}
              className="w-full"
            >
              {saveEntitlementMutation.isPending
                ? 'Saving…'
                : editingEntitlement
                  ? 'Update Entitlement'
                  : 'Create Entitlement'}
            </Button>
          </div>
          <div className="flex items-end">
            <Button
              variant="ghost"
              onClick={() => {
                setEditingEntitlement(null)
                setEntitlementForm(emptyEntitlementForm)
              }}
              className="w-full"
            >
              Reset
            </Button>
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border border-border">
          <table className="min-w-full divide-y divide-border text-sm">
            <thead className="bg-muted">
              <tr>
                {['Service', 'Product', 'Action', 'Effect', 'Status', 'Expires', 'Actions'].map(header => (
                  <th key={header} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!selectedTenantId ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                    Select a tenant to manage entitlements.
                  </td>
                </tr>
              ) : isLoadingEntitlements ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                    Loading entitlements…
                  </td>
                </tr>
              ) : entitlements?.length ? (
                entitlements.map(entitlement => (
                  <tr key={entitlement.id}>
                    <td className="px-4 py-3 text-foreground">{entitlement.serviceName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">{entitlement.productCode}</td>
                    <td className="px-4 py-3 text-muted-foreground">{entitlement.action ?? '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={entitlement.effect}>{entitlement.effect}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={entitlement.status}>{entitlement.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(entitlement.expiresAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => startEdit(entitlement)}>
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteEntitlementMutation.mutate(entitlement.id)}
                          disabled={deleteEntitlementMutation.isPending}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                    No entitlements for this tenant yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
