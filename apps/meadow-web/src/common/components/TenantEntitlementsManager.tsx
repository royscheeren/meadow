import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import type { ServiceName, TenantEntitlement } from '@meadow/shared-types'
import { createTenantEntitlement, deleteTenantEntitlement, updateTenantEntitlement } from '../api/authz/index'
import { queryTenantEntitlements } from '../queries/queries'
import { emptyEntitlementForm, entitlementToFormState, formatDate, toTenantEntitlementPayload } from '../utils/access'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { FieldGroup } from './ui/FieldGroup'
import { Input } from './ui/Input'
import { Select } from './ui/Select'

const serviceNames: ServiceName[] = ['harbour', 'gatehouse', 'wallet']

type TenantEntitlementsManagerProps = {
  tenantId: string
  readOnly?: boolean
}

export function TenantEntitlementsManager({ tenantId, readOnly }: TenantEntitlementsManagerProps) {
  const qc = useQueryClient()
  const [editingEntitlement, setEditingEntitlement] = useState<TenantEntitlement | null>(null)
  const [entitlementForm, setEntitlementForm] = useState(emptyEntitlementForm)
  const { data: entitlements, isLoading } = useQuery(queryTenantEntitlements(tenantId))

  const invalidateEntitlements = () => qc.invalidateQueries({ queryKey: ['tenantEntitlements', tenantId] })

  const saveEntitlementMutation = useMutation({
    mutationFn: async () => {
      const payload = toTenantEntitlementPayload(entitlementForm)

      if (editingEntitlement) {
        return updateTenantEntitlement(tenantId, editingEntitlement.id, payload)
      }

      return createTenantEntitlement(tenantId, payload)
    },
    onSuccess: () => {
      setEditingEntitlement(null)
      setEntitlementForm(emptyEntitlementForm)
      void invalidateEntitlements()
    },
  })

  const deleteEntitlementMutation = useMutation({
    mutationFn: (id: string) => deleteTenantEntitlement(tenantId, id),
    onSuccess: () => {
      void invalidateEntitlements()
    },
  })

  const startEdit = (entitlement: TenantEntitlement) => {
    setEditingEntitlement(entitlement)
    setEntitlementForm(entitlementToFormState(entitlement))
  }

  const resetForm = () => {
    setEditingEntitlement(null)
    setEntitlementForm(emptyEntitlementForm)
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Tenant Entitlements</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manual product flags per tenant and service, with optional action overrides.
          </p>
        </div>
        {readOnly && <Badge variant="neutral">Protected admin tenant</Badge>}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-5">
        <FieldGroup label="Service" required>
          <Select
            value={entitlementForm.serviceName}
            onChange={(e) =>
              setEntitlementForm((current) => ({ ...current, serviceName: e.target.value as ServiceName }))
            }
            disabled={readOnly}
          >
            {serviceNames.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </Select>
        </FieldGroup>
        <FieldGroup label="Product Code" required>
          <Input
            value={entitlementForm.productCode}
            onChange={(e) => setEntitlementForm((current) => ({ ...current, productCode: e.target.value }))}
            placeholder="harbour_core"
            disabled={readOnly}
          />
        </FieldGroup>
        <FieldGroup label="Action Override">
          <Input
            value={entitlementForm.action}
            onChange={(e) => setEntitlementForm((current) => ({ ...current, action: e.target.value }))}
            placeholder="report.delete"
            disabled={readOnly}
          />
        </FieldGroup>
        <FieldGroup label="Effect">
          <Select
            value={entitlementForm.effect}
            onChange={(e) =>
              setEntitlementForm((current) => ({ ...current, effect: e.target.value as 'allow' | 'deny' }))
            }
            disabled={readOnly}
          >
            <option value="allow">allow</option>
            <option value="deny">deny</option>
          </Select>
        </FieldGroup>
        <FieldGroup label="Status">
          <Select
            value={entitlementForm.status}
            onChange={(e) =>
              setEntitlementForm((current) => ({ ...current, status: e.target.value as 'active' | 'inactive' }))
            }
            disabled={readOnly}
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
            onChange={(e) => setEntitlementForm((current) => ({ ...current, expiresAt: e.target.value }))}
            disabled={readOnly}
          />
        </FieldGroup>
        <div className="flex items-end">
          <Button
            onClick={() => saveEntitlementMutation.mutate()}
            disabled={readOnly || !entitlementForm.productCode || saveEntitlementMutation.isPending}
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
          <Button variant="ghost" onClick={resetForm} className="w-full" disabled={saveEntitlementMutation.isPending}>
            Reset
          </Button>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted">
            <tr>
              {['Service', 'Product', 'Action', 'Effect', 'Status', 'Expires', 'Actions'].map((header) => (
                <th
                  key={header}
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                  Loading entitlements…
                </td>
              </tr>
            ) : entitlements?.length ? (
              entitlements.map((entitlement) => (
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
                      <Button variant="outline" size="sm" onClick={() => startEdit(entitlement)} disabled={readOnly}>
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteEntitlementMutation.mutate(entitlement.id)}
                        disabled={readOnly || deleteEntitlementMutation.isPending}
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
  )
}
