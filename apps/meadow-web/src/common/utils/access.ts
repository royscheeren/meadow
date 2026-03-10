import type { ServiceName, TenantEntitlement } from '@meadow/shared-types'

export type ServiceKeyFormState = {
  serviceName: ServiceName
  environment: string
  expiresAt: string
}

export type EntitlementFormState = {
  serviceName: ServiceName
  productCode: string
  action: string
  effect: 'allow' | 'deny'
  status: 'active' | 'inactive'
  expiresAt: string
}

export const emptyServiceKeyForm: ServiceKeyFormState = {
  serviceName: 'harbour',
  environment: 'development',
  expiresAt: '',
}

export const emptyEntitlementForm: EntitlementFormState = {
  serviceName: 'harbour',
  productCode: '',
  action: '',
  effect: 'allow',
  status: 'active',
  expiresAt: '',
}

const normalizeOptionalText = (value: string) => {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

export const toIsoOrNull = (value: string) => {
  const trimmed = value.trim()
  return trimmed ? new Date(trimmed).toISOString() : null
}

export const toServiceApiKeyPayload = (form: ServiceKeyFormState) => ({
  serviceName: form.serviceName,
  environment: form.environment.trim(),
  expiresAt: toIsoOrNull(form.expiresAt),
})

export const toTenantEntitlementPayload = (form: EntitlementFormState) => ({
  serviceName: form.serviceName,
  productCode: form.productCode.trim(),
  action: normalizeOptionalText(form.action),
  effect: form.effect,
  status: form.status,
  expiresAt: toIsoOrNull(form.expiresAt),
})

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

export function formatDateTimeLocal(value?: Date | string | null) {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 16)
}

export const entitlementToFormState = (entitlement: TenantEntitlement): EntitlementFormState => ({
  serviceName: entitlement.serviceName,
  productCode: entitlement.productCode,
  action: entitlement.action ?? '',
  effect: entitlement.effect,
  status: entitlement.status,
  expiresAt: formatDateTimeLocal(entitlement.expiresAt),
})
