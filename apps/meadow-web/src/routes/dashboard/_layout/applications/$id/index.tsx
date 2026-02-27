import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import type { Environment } from '@meadow/shared-types'

import { fetchApplicationById } from '../../../../../common/api/applications/index.js'
import { createEnvironment, updateEnvironment, type UpdateEnvironmentInput } from '../../../../../common/api/environments/index.js'
import { Button } from '../../../../../common/components/ui/Button.js'
import { Badge } from '../../../../../common/components/ui/Badge.js'
import { Input, Textarea } from '../../../../../common/components/ui/Input.js'
import { Select } from '../../../../../common/components/ui/Select.js'
import { FieldGroup } from '../../../../../common/components/ui/FieldGroup.js'
import { GRANT_TYPE_OPTIONS, RESPONSE_TYPE_OPTIONS } from '../../../../../common/constants/oidc.js'

export const Route = createFileRoute('/dashboard/_layout/applications/$id/')({
  component: SettingsTab,
})

const toLines = (s: string) =>
  s.split('\n').map(l => l.trim()).filter(Boolean)

function SettingsTab() {
  const { id } = Route.useParams()
  const qc = useQueryClient()

  const { data: application } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => fetchApplicationById(id),
  })

  const addProdMutation = useMutation({
    mutationFn: () => createEnvironment(id, { type: 'production' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications', id] })
      qc.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  if (!application) return null

  const hasProd = application.environments?.some((e: Environment) => e.type === 'production')

  // Determine editing state from parent layout via URL or local state
  // For now, each environment card has its own inline edit via the parent's Edit button
  // The parent layout controls isEditing — but since we can't easily share state
  // between layout and child routes without context, we use our own toggle here.

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-border">
        <h2 className="text-lg font-medium text-foreground">Environments</h2>
        {!hasProd && (
          <Button
            size="sm"
            onClick={() => addProdMutation.mutate()}
            disabled={addProdMutation.isPending}
          >
            {addProdMutation.isPending ? 'Adding...' : 'Add Production'}
          </Button>
        )}
      </div>

      {application.environments?.map((env: Environment) => (
        <EnvironmentCard key={env.id} appId={id} env={env} />
      ))}
    </div>
  )
}

function EnvironmentCard({ appId, env }: { appId: string; env: Environment }) {
  const qc = useQueryClient()

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    watch,
    setValue,
  } = useForm<EnvFormValues>({
    values: {
      redirectUris: env.redirect_uris?.join('\n') ?? '',
      postLogoutRedirectUris: env.post_logout_redirect_uris?.join('\n') ?? '',
      grantTypes: env.grant_types ?? [],
      responseTypes: env.response_types ?? [],
      scope: env.scope ?? '',
      tokenEndpointAuthMethod: env.token_endpoint_auth_method ?? 'client_secret_basic',
      clientUri: env.client_uri ?? '',
      logoUri: env.logo_uri ?? '',
      allowedCorsOrigins: env.allowed_cors_origins?.join('\n') ?? '',
    },
  })

  const mutation = useMutation({
    mutationFn: (input: UpdateEnvironmentInput) => updateEnvironment(appId, env.id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications', appId] })
    },
  })

  const onSubmit = handleSubmit(data => {
    mutation.mutate({
      redirect_uris: toLines(data.redirectUris),
      post_logout_redirect_uris: toLines(data.postLogoutRedirectUris),
      grant_types: data.grantTypes,
      response_types: data.responseTypes,
      scope: data.scope,
      token_endpoint_auth_method: data.tokenEndpointAuthMethod,
      client_uri: data.clientUri || null,
      logo_uri: data.logoUri || null,
      allowed_cors_origins: toLines(data.allowedCorsOrigins),
    })
  })

  const grantTypes = watch('grantTypes')
  const responseTypes = watch('responseTypes')

  const toggleArrayValue = (field: 'grantTypes' | 'responseTypes', value: string) => {
    const current = field === 'grantTypes' ? grantTypes : responseTypes
    const next = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value]
    setValue(field, next, { shouldDirty: true })
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-border p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Badge variant={env.type}>{env.type}</Badge>
        {isDirty && (
          <Button type="submit" size="sm" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save'}
          </Button>
        )}
      </div>

      {/* Read-only fields */}
      <div className="space-y-2 text-sm">
        <Row label="Client ID" value={env.hydraClientId} mono />
        {env.client_secret && <Row label="Client Secret" value={env.client_secret} mono />}
      </div>

      {/* Editable fields */}
      <FieldGroup
        label="Redirect URIs"
        required
        error={errors.redirectUris?.message || (errors.redirectUris ? 'At least one URI required' : undefined)}
      >
        <Textarea
          {...register('redirectUris', { required: true })}
          rows={3}
          placeholder={'https://app.example.com/callback\nhttps://localhost:3000/callback'}
          className="font-mono text-xs"
        />
      </FieldGroup>

      <FieldGroup label="Post-Logout Redirect URIs">
        <Textarea
          {...register('postLogoutRedirectUris')}
          rows={2}
          placeholder="https://app.example.com"
          className="font-mono text-xs"
        />
      </FieldGroup>

      <FieldGroup label="Grant Types">
        <div className="flex flex-wrap gap-2 mt-1">
          {GRANT_TYPE_OPTIONS.map(opt => {
            const active = grantTypes.includes(opt.value)
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleArrayValue('grantTypes', opt.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  active
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </FieldGroup>

      <FieldGroup label="Response Types">
        <div className="flex flex-wrap gap-2 mt-1">
          {RESPONSE_TYPE_OPTIONS.map(opt => {
            const active = responseTypes.includes(opt.value)
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleArrayValue('responseTypes', opt.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                  active
                    ? 'border-primary bg-primary/15 text-primary'
                    : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </FieldGroup>

      <FieldGroup label="Scope">
        <Input {...register('scope')} placeholder="openid profile email offline_access" />
      </FieldGroup>

      <FieldGroup label="Token Endpoint Auth Method">
        <Select {...register('tokenEndpointAuthMethod')}>
          <option value="client_secret_basic">Client Secret Basic</option>
          <option value="client_secret_post">Client Secret Post</option>
          <option value="none">None (public client)</option>
        </Select>
      </FieldGroup>

      <FieldGroup label="Client URI">
        <Input {...register('clientUri')} type="url" placeholder="https://app.example.com" />
      </FieldGroup>

      <FieldGroup label="Logo URI">
        <Input {...register('logoUri')} type="url" placeholder="https://app.example.com/logo.png" />
      </FieldGroup>

      <FieldGroup label="Allowed CORS Origins">
        <Textarea
          {...register('allowedCorsOrigins')}
          rows={2}
          placeholder="https://app.example.com"
          className="font-mono text-xs"
        />
      </FieldGroup>

      {mutation.isError && (
        <p className="text-sm text-destructive">{(mutation.error as Error).message}</p>
      )}
    </form>
  )
}

/* -- Types ----------------------------------------------------------------- */

type EnvFormValues = {
  redirectUris: string
  postLogoutRedirectUris: string
  grantTypes: string[]
  responseTypes: string[]
  scope: string
  tokenEndpointAuthMethod: string
  clientUri: string
  logoUri: string
  allowedCorsOrigins: string
}

/* -- Helpers ---------------------------------------------------------------- */

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`mt-0.5 text-foreground whitespace-pre-wrap ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  )
}
