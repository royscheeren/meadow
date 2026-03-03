import type { Environment } from '@meadow/shared-types'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'

import {
  deleteApplication,
  fetchApplicationById,
  updateApplication,
} from '../../../../common/api/applications/index.js'
import {
  createEnvironment,
  updateEnvironment,
  type UpdateEnvironmentInput,
} from '../../../../common/api/environments/index.js'
import { Badge } from '../../../../common/components/ui/Badge.js'
import { Button } from '../../../../common/components/ui/Button.js'
import { FieldGroup } from '../../../../common/components/ui/FieldGroup.js'
import { Input, Textarea } from '../../../../common/components/ui/Input.js'
import { Select } from '../../../../common/components/ui/Select.js'
import { GRANT_TYPE_OPTIONS, RESPONSE_TYPE_OPTIONS } from '../../../../common/constants/oidc.js'
import { useWorkspace } from '../../../../common/context/WorkspaceContext.js'

export const Route = createFileRoute('/dashboard/_layout/applications/$id')({
  component: ApplicationDetailPage,
})

const toLines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

function ApplicationDetailPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)
  const { selectedApplicationId, selectApplication } = useWorkspace()

  const { data: application, isLoading } = useQuery({
    queryKey: ['applications', id],
    queryFn: () => fetchApplicationById(id),
  })

  useEffect(() => {
    if (selectedApplicationId !== id) {
      selectApplication(id)
    }
  }, [id, selectedApplicationId, selectApplication])

  const deleteMutation = useMutation({
    mutationFn: () => deleteApplication(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications'] })
      navigate({ to: '/dashboard/applications' })
    },
  })

  const addProdMutation = useMutation({
    mutationFn: () => createEnvironment(id, { type: 'production' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications', id] })
      qc.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  if (isLoading) return <p className="text-muted-foreground">Loading&hellip;</p>
  if (!application) return <p className="text-muted-foreground">Application not found.</p>

  const hasProd = application.environments?.some((e: Environment) => e.type === 'production')

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        {isEditing ? (
          <EditableName appId={id} currentName={application.name} />
        ) : (
          <h1 className="text-2xl font-semibold text-foreground">{application.name}</h1>
        )}
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => setIsEditing((prev) => !prev)}>
            {isEditing ? 'Done' : 'Edit'}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              if (confirm('Delete this application?')) deleteMutation.mutate()
            }}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Environments */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <h2 className="text-lg font-medium text-foreground">Environments</h2>
          {!hasProd && (
            <Button size="sm" onClick={() => addProdMutation.mutate()} disabled={addProdMutation.isPending}>
              {addProdMutation.isPending ? 'Adding...' : 'Add Production'}
            </Button>
          )}
        </div>

        {application.environments?.map((env: Environment) =>
          isEditing ? (
            <EnvironmentEditCard key={env.id} appId={id} env={env} />
          ) : (
            <EnvironmentReadCard key={env.id} env={env} />
          ),
        )}
      </div>
    </div>
  )
}

/* ── Editable name ─────────────────────────────────────────────── */

function EditableName({ appId, currentName }: { appId: string; currentName: string }) {
  const qc = useQueryClient()
  const [name, setName] = useState(currentName)

  const mutation = useMutation({
    mutationFn: (newName: string) => updateApplication(appId, { name: newName }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['applications', appId] })
      qc.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  return (
    <div className="flex items-center gap-2">
      <Input value={name} onChange={(e) => setName(e.target.value)} className="text-2xl font-semibold h-10" />
      <Button
        size="sm"
        disabled={mutation.isPending || name === currentName || !name.trim()}
        onClick={() => mutation.mutate(name)}
      >
        {mutation.isPending ? 'Saving...' : 'Save'}
      </Button>
    </div>
  )
}

/* ── Read-only environment card ────────────────────────────────── */

function EnvironmentReadCard({ env }: { env: Environment }) {
  return (
    <div className="rounded-lg border border-border p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Badge variant={env.type}>{env.type}</Badge>
      </div>

      <div className="space-y-2 text-sm">
        <Row label="Client ID" value={env.hydraClientId} mono />
        {env.client_secret && <Row label="Client Secret" value={env.client_secret} mono />}
        <Row label="Redirect URIs" value={env.redirect_uris?.join('\n') || '\u2014'} mono />
        <Row label="Post-Logout Redirect URIs" value={env.post_logout_redirect_uris?.join('\n') || '\u2014'} mono />
        <Row label="Grant Types" value={env.grant_types?.join(', ') || '\u2014'} />
        <Row label="Response Types" value={env.response_types?.join(', ') || '\u2014'} />
        <Row label="Scope" value={env.scope || '\u2014'} />
        <Row label="Token Auth Method" value={env.token_endpoint_auth_method || '\u2014'} />
        <Row label="Allowed CORS Origins" value={env.allowed_cors_origins?.join('\n') || '\u2014'} mono />
      </div>
    </div>
  )
}

/* ── Editable environment card ─────────────────────────────────── */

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

function EnvironmentEditCard({ appId, env }: { appId: string; env: Environment }) {
  const qc = useQueryClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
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

  const onSubmit = handleSubmit((data) => {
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
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
    setValue(field, next)
  }

  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-border p-4 space-y-4">
      <div className="flex items-center justify-between">
        <Badge variant={env.type}>{env.type}</Badge>
        <Button type="submit" size="sm" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving...' : 'Save'}
        </Button>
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
          {GRANT_TYPE_OPTIONS.map((opt) => {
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
          {RESPONSE_TYPE_OPTIONS.map((opt) => {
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

      {mutation.isError && <p className="text-sm text-destructive">{(mutation.error as Error).message}</p>}
    </form>
  )
}

/* ── Helpers ───────────────────────────────────────────────────── */

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`mt-0.5 text-foreground whitespace-pre-wrap ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  )
}
